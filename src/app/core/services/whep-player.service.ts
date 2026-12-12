import { Injectable, signal } from '@angular/core';

export type StreamState = 'idle' | 'loading' | 'connecting' | 'playing' | 'disconnected' | 'error';

export const DEFAULT_RTC_CONFIGURATION: RTCConfiguration = {
    iceServers: [
        { urls: 'stun:stun.cloudflare.com:3478' }
    ]
};

/** Timeout strictly dedicated to the WHEP HTTP POST signaling exchange (independent of ICE gathering). */
export const WHEP_POST_TIMEOUT_MS = 15000;
export const ICE_GATHERING_TIMEOUT_MS = 1500;

@Injectable()
export class WhepPlayerService {
    #peerConnection: RTCPeerConnection | null = null;
    #resourceLocation: string | null = null;
    #activeWhepUrl: string | null = null;
    #connectAbortController: AbortController | null = null;
    #sessionAttemptId = 0;

    #muteTimer: ReturnType<typeof setTimeout> | null = null;
    #statsInterval: ReturnType<typeof setInterval> | null = null;
    #lastVideoMetric: number | null = null;
    #consecutiveZeroFrames = 0;

    /**
     * Callback triggered when a stream interruption, freeze, or video track end is detected.
     */
    onStreamInterrupted?: () => void;

    readonly state = signal<StreamState>('idle');
    readonly errorMessage = signal<string | null>(null);
    readonly mediaStream = signal<MediaStream | null>(null);

    /**
     * Connects to MediaMTX using the WHEP standard protocol.
     * - Each connect() attempt is isolated by a monotonic sessionAttemptId and its own AbortController.
     * - ICE gathering (1.5s cap) runs independently from the WHEP POST signaling timeout (15s),
     *   accommodating MediaMTX's 10s RTSP cold-start budget over 4G/5G.
     * - Transitions to 'playing' only when ICE/PeerConnection actually connects (never prematurely on ontrack).
     */
    async connect(
        whepUrl: string,
        streamToken: string,
        rtcConfig?: RTCConfiguration
    ): Promise<MediaStream> {
        // Synchronously release any previous session and terminate its WHEP resource without blocking new attempt
        const previousDeleteUrl = this.#releaseActiveSessionLocally();
        if (previousDeleteUrl) {
            void this.#sendWhepDelete(previousDeleteUrl);
        }

        const attemptId = ++this.#sessionAttemptId;
        this.#activeWhepUrl = whepUrl;
        this.state.set('connecting');
        this.errorMessage.set(null);

        const currentAbortController = new AbortController();
        this.#connectAbortController = currentAbortController;

        let isTimeout = false;
        let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

        const clearPostTimeout = () => {
            if (timeoutTimer !== null) {
                clearTimeout(timeoutTimer);
                timeoutTimer = null;
            }
        };

        try {
            // 1. Instantiate RTCPeerConnection with provided or default STUN/ICE configuration
            const config = rtcConfig ?? DEFAULT_RTC_CONFIGURATION;
            const pc = new RTCPeerConnection(config);
            this.#peerConnection = pc;

            const incomingStream = new MediaStream();
            this.mediaStream.set(incomingStream);

            // 2. Add recvonly transceivers for video and audio
            pc.addTransceiver('video', { direction: 'recvonly' });
            pc.addTransceiver('audio', { direction: 'recvonly' });

            // 3. Setup event listeners guarded by attemptId
            pc.ontrack = (event: RTCTrackEvent) => {
                if (attemptId !== this.#sessionAttemptId || this.#peerConnection !== pc) {
                    return;
                }

                const track = event.track;
                // Only monitor video track mute/ended events: muted/absent audio on RTSP cameras
                // must NEVER trigger false stream interruptions every 2.5s.
                if (track && track.kind === 'video') {
                    track.onmute = () => {
                        if (attemptId !== this.#sessionAttemptId) return;
                        this.#startMuteToleranceTimer(attemptId);
                    };
                    track.onunmute = () => {
                        if (attemptId !== this.#sessionAttemptId) return;
                        this.#clearMuteToleranceTimer();
                    };
                    track.onended = () => {
                        if (attemptId !== this.#sessionAttemptId) return;
                        this.#clearMuteToleranceTimer();
                        this.onStreamInterrupted?.();
                    };
                }

                if (event.streams && event.streams[0]) {
                    this.mediaStream.set(event.streams[0]);
                } else if (event.track) {
                    try {
                        incomingStream.addTrack(event.track);
                    } catch {
                        // In case synthetic track mock does not satisfy native MediaStream.addTrack
                    }
                    this.mediaStream.set(incomingStream);
                }

                // Transition to 'playing' only if ICE/PeerConnection is already connected
                const iceConnected =
                    pc.iceConnectionState === 'connected' ||
                    pc.iceConnectionState === 'completed' ||
                    pc.connectionState === 'connected';
                if (iceConnected) {
                    this.state.set('playing');
                }
                this.#startStatsMonitoring(attemptId);
            };

            pc.onconnectionstatechange = () => {
                if (attemptId !== this.#sessionAttemptId || this.#peerConnection !== pc) {
                    return;
                }
                const cState = pc.connectionState;
                if (cState === 'connected') {
                    this.state.set('playing');
                } else if (cState === 'disconnected') {
                    if (this.state() === 'playing') {
                        this.state.set('disconnected');
                        this.onStreamInterrupted?.();
                    }
                } else if (cState === 'failed') {
                    this.state.set('error');
                    this.errorMessage.set('Se perdió la conexión con la cámara.');
                    this.onStreamInterrupted?.();
                }
            };

            pc.oniceconnectionstatechange = () => {
                if (attemptId !== this.#sessionAttemptId || this.#peerConnection !== pc) {
                    return;
                }
                const iceState = pc.iceConnectionState;
                if (iceState === 'connected' || iceState === 'completed') {
                    this.state.set('playing');
                } else if (iceState === 'failed') {
                    this.state.set('error');
                    this.errorMessage.set('Se perdió la conexión con la cámara.');
                    this.onStreamInterrupted?.();
                } else if (iceState === 'disconnected') {
                    if (this.state() === 'playing') {
                        this.state.set('disconnected');
                        this.onStreamInterrupted?.();
                    }
                }
            };

            // Check if cancelled before proceeding
            if (currentAbortController.signal.aborted || attemptId !== this.#sessionAttemptId) {
                throw new DOMException('Aborted before SDP offer', 'AbortError');
            }

            // 4. Create and set local SDP Offer
            const offer = await pc.createOffer();
            if (currentAbortController.signal.aborted || attemptId !== this.#sessionAttemptId) {
                throw new DOMException('Connection aborted by user', 'AbortError');
            }
            await pc.setLocalDescription(offer);

            // 5. Wait for ICE gathering to complete BEFORE starting the WHEP POST signaling timeout
            await this.#waitForIceGatheringComplete(pc, currentAbortController.signal);

            // Check if cancelled before fetch
            if (currentAbortController.signal.aborted || attemptId !== this.#sessionAttemptId) {
                throw new DOMException('Connection aborted by user', 'AbortError');
            }

            const offerSdp = pc.localDescription?.sdp || offer.sdp;
            if (!offerSdp) {
                throw new Error('No se pudo generar la descripción SDP local.');
            }

            // 6. Start dedicated WHEP POST timeout (15s) independent of ICE gathering
            timeoutTimer = setTimeout(() => {
                isTimeout = true;
                try {
                    currentAbortController.abort(new DOMException('Timeout', 'TimeoutError'));
                } catch {
                    currentAbortController.abort();
                }
            }, WHEP_POST_TIMEOUT_MS);

            // Post SDP offer to MediaMTX WHEP endpoint with Authorization Bearer header
            let response: Response;
            try {
                response = await fetch(whepUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/sdp',
                        'Authorization': `Bearer ${streamToken}`,
                    },
                    body: offerSdp,
                    signal: currentAbortController.signal,
                });
            } catch (fetchErr: any) {
                clearPostTimeout();
                if (isTimeout || currentAbortController.signal.reason?.name === 'TimeoutError' || fetchErr?.name === 'TimeoutError') {
                    throw new Error('Se agotó el tiempo de espera para conectar con la cámara.');
                }
                if (currentAbortController.signal.aborted || fetchErr?.name === 'AbortError') {
                    throw new DOMException('Connection aborted by user', 'AbortError');
                }
                throw new Error('No se pudo contactar al Gateway.');
            }
            clearPostTimeout();

            if (attemptId !== this.#sessionAttemptId || currentAbortController.signal.aborted) {
                // If MediaMTX already created a resource for this superseded attempt, release it cleanly
                const staleLocation = response.headers.get('Location') || response.headers.get('location');
                if (staleLocation) {
                    void this.#sendWhepDelete(this.#resolveResourceUrl(whepUrl, staleLocation));
                }
                throw new DOMException('Connection aborted by user', 'AbortError');
            }

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    throw new Error('No tenés permisos para visualizar esta cámara.');
                } else if (response.status === 404) {
                    throw new Error('Cámara no disponible.');
                } else {
                    throw new Error('No se pudo iniciar la transmisión.');
                }
            }

            // Store resource location if returned by MediaMTX for future WHEP session termination
            const locationHeader = response.headers.get('Location') || response.headers.get('location');
            if (locationHeader) {
                this.#resourceLocation = this.#resolveResourceUrl(whepUrl, locationHeader);
            }

            // 7. Process SDP answer
            const answerSdp = await response.text();
            if (attemptId !== this.#sessionAttemptId || currentAbortController.signal.aborted) {
                throw new DOMException('Connection aborted by user', 'AbortError');
            }
            await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: answerSdp }));

            return this.mediaStream() || incomingStream;
        } catch (error: any) {
            clearPostTimeout();

            // If this attempt has already been superseded by disconnect() or a newer connect(),
            // NEVER touch shared state or cleanup resources belonging to the new attempt.
            if (attemptId !== this.#sessionAttemptId) {
                throw error;
            }

            const isTimeoutError = isTimeout || error?.name === 'TimeoutError' || error?.message?.includes('tiempo de espera');
            const isUserAbort = (error?.name === 'AbortError' || currentAbortController.signal.aborted) && !isTimeoutError;

            if (isUserAbort) {
                // User disconnected or component destroyed: do not set error state
                this.cleanupLocalResources();
                this.state.set('disconnected');
                throw error;
            }

            this.state.set('error');
            const msg = isTimeoutError
                ? 'Se agotó el tiempo de espera para conectar con la cámara.'
                : (error?.message || 'No se pudo iniciar la transmisión.');
            this.errorMessage.set(msg);
            this.cleanupLocalResources();
            throw error;
        } finally {
            clearPostTimeout();
            if (this.#connectAbortController === currentAbortController) {
                this.#connectAbortController = null;
            }
        }
    }

    /**
     * Sends trickle ICE candidates or ICE restart fragment via HTTP PATCH to the active WHEP session resource.
     */
    async patchIceCandidates(sdpFragment: string, etag?: string): Promise<boolean> {
        if (!this.#resourceLocation || !sdpFragment) {
            return false;
        }

        const headers: Record<string, string> = {
            'Content-Type': 'application/trickle-ice-sdpfrag',
        };
        if (etag) {
            headers['If-Match'] = etag;
        }

        try {
            const response = await fetch(this.#resourceLocation, {
                method: 'PATCH',
                headers,
                body: sdpFragment,
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    /**
     * Disconnects the active WebRTC stream, immediately releasing local resources and
     * advancing sessionAttemptId so a slow WHEP DELETE can never interfere with a
     * subsequent connect() call.
     */
    async disconnect(): Promise<void> {
        const deleteUrl = this.#releaseActiveSessionLocally();
        this.state.set('disconnected');

        if (deleteUrl) {
            await this.#sendWhepDelete(deleteUrl);
        }
    }

    /**
     * Synchronously invalidates the active attempt, aborts any in-flight fetch,
     * captures the WHEP resource URL, and cleans up all local PeerConnection/track resources.
     */
    #releaseActiveSessionLocally(): string | null {
        this.#sessionAttemptId++;

        if (this.#connectAbortController) {
            const ctrl = this.#connectAbortController;
            this.#connectAbortController = null;
            try {
                ctrl.abort(new DOMException('User disconnected', 'AbortError'));
            } catch {
                ctrl.abort();
            }
        }

        const deleteUrl = this.#resourceLocation;
        this.#resourceLocation = null;

        this.cleanupLocalResources();
        return deleteUrl;
    }

    async #sendWhepDelete(deleteUrl: string): Promise<void> {
        let deleteTimer: ReturnType<typeof setTimeout> | null = null;
        try {
            const deleteController = new AbortController();
            deleteTimer = setTimeout(() => {
                deleteController.abort();
            }, 4000);

            await fetch(deleteUrl, {
                method: 'DELETE',
                signal: deleteController.signal,
            });
        } catch {
            // Ignore network errors or timeouts during session release
        } finally {
            if (deleteTimer !== null) {
                clearTimeout(deleteTimer);
            }
        }
    }

    /**
     * Cleans up local PeerConnection, tracks, and media stream references.
     */
    private cleanupLocalResources(): void {
        this.#stopStatsMonitoring();
        this.#clearMuteToleranceTimer();

        const stream = this.mediaStream();
        if (stream) {
            stream.getTracks().forEach((track) => {
                track.onmute = null;
                track.onunmute = null;
                track.onended = null;
                try {
                    track.stop();
                } catch {
                    // Ignore track stopping errors
                }
            });
        }

        if (this.#peerConnection) {
            this.#peerConnection.ontrack = null;
            this.#peerConnection.onconnectionstatechange = null;
            this.#peerConnection.oniceconnectionstatechange = null;
            this.#peerConnection.onicegatheringstatechange = null;
            try {
                this.#peerConnection.close();
            } catch {
                // Ignore closing errors
            }
            this.#peerConnection = null;
        }

        this.mediaStream.set(null);
        this.#activeWhepUrl = null;
    }

    #startMuteToleranceTimer(attemptId: number): void {
        this.#clearMuteToleranceTimer();
        // Wait 2.5s tolerance to avoid spurious reconnections on brief video keyframe gaps
        this.#muteTimer = setTimeout(() => {
            if (attemptId !== this.#sessionAttemptId) {
                return;
            }
            if (this.state() === 'playing') {
                this.onStreamInterrupted?.();
            }
        }, 2500);
    }

    #clearMuteToleranceTimer(): void {
        if (this.#muteTimer !== null) {
            clearTimeout(this.#muteTimer);
            this.#muteTimer = null;
        }
    }

    #startStatsMonitoring(attemptId: number): void {
        this.#stopStatsMonitoring();
        this.#lastVideoMetric = null;
        this.#consecutiveZeroFrames = 0;

        this.#statsInterval = setInterval(async () => {
            if (attemptId !== this.#sessionAttemptId) {
                this.#stopStatsMonitoring();
                return;
            }
            const pc = this.#peerConnection;
            if (!pc || this.state() !== 'playing') {
                return;
            }
            if (typeof pc.getStats !== 'function') {
                return;
            }

            try {
                const stats = await pc.getStats();
                if (attemptId !== this.#sessionAttemptId) {
                    return;
                }

                let currentVideoMetric: number | null = null;

                stats.forEach((report: any) => {
                    if (report.type === 'inbound-rtp' && (report.kind === 'video' || report.mediaType === 'video')) {
                        if (typeof report.framesReceived === 'number') {
                            currentVideoMetric = report.framesReceived;
                        } else if (typeof report.framesDecoded === 'number') {
                            currentVideoMetric = report.framesDecoded;
                        } else if (typeof report.bytesReceived === 'number') {
                            currentVideoMetric = report.bytesReceived;
                        }
                    }
                });

                if (currentVideoMetric !== null) {
                    if (this.#lastVideoMetric !== null && currentVideoMetric === this.#lastVideoMetric) {
                        this.#consecutiveZeroFrames++;
                        // If no new video frames/bytes arrive over 2 checks (approx 5s) despite being connected
                        if (this.#consecutiveZeroFrames >= 2) {
                            this.#stopStatsMonitoring();
                            this.onStreamInterrupted?.();
                        }
                    } else {
                        this.#lastVideoMetric = currentVideoMetric;
                        this.#consecutiveZeroFrames = 0;
                    }
                }
            } catch {
                // Ignore stats errors
            }
        }, 2500);
    }

    #stopStatsMonitoring(): void {
        if (this.#statsInterval !== null) {
            clearInterval(this.#statsInterval);
            this.#statsInterval = null;
        }
        this.#lastVideoMetric = null;
        this.#consecutiveZeroFrames = 0;
    }

    /**
     * Awaits until ICE candidate gathering reaches 'complete' state (or 1.5s fallback / abort).
     */
    #waitForIceGatheringComplete(pc: RTCPeerConnection, signal?: AbortSignal): Promise<void> {
        if (pc.iceGatheringState === 'complete' || signal?.aborted) {
            return Promise.resolve();
        }

        return new Promise<void>((resolve) => {
            let timeoutId: ReturnType<typeof setTimeout> | null = null;

            const finish = () => {
                pc.removeEventListener('icegatheringstatechange', checkState);
                signal?.removeEventListener('abort', finish);
                if (timeoutId !== null) {
                    clearTimeout(timeoutId);
                    timeoutId = null;
                }
                resolve();
            };

            const checkState = () => {
                if (pc.iceGatheringState === 'complete') {
                    finish();
                }
            };

            pc.addEventListener('icegatheringstatechange', checkState);
            signal?.addEventListener('abort', finish, { once: true });

            // Timeout safety fallback (1.5s) to avoid blocking indefinitely
            timeoutId = setTimeout(finish, ICE_GATHERING_TIMEOUT_MS);
        });
    }

    /**
     * Resolves absolute resource URL from WHEP endpoint and Location header.
     * Supports root-relative paths (/path/whep/uuid), child-relative paths (uuid),
     * and normalizes origin to match baseWhepUrl (preventing cross-origin leakage or
     * upstream http://localhost:8889 redirects when accessed via Tailscale Serve HTTPS).
     */
    #resolveResourceUrl(baseWhepUrl: string, locationHeader: string): string {
        const trimmedLocation = locationHeader.trim();
        try {
            const base = new URL(baseWhepUrl);
            let effectiveBase = base.toString();

            if (!trimmedLocation.startsWith('/') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmedLocation)) {
                const baseWithSlash = new URL(base.toString());
                baseWithSlash.search = '';
                baseWithSlash.hash = '';
                if (!baseWithSlash.pathname.endsWith('/')) {
                    baseWithSlash.pathname = `${baseWithSlash.pathname}/`;
                }
                effectiveBase = baseWithSlash.toString();
            }

            const resolved = new URL(trimmedLocation, effectiveBase);

            if (resolved.origin !== base.origin) {
                return new URL(`${resolved.pathname}${resolved.search}`, base.origin).toString();
            }

            return resolved.toString();
        } catch {
            return trimmedLocation;
        }
    }
}
