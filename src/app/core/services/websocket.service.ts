import { Injectable } from '@angular/core';
import { Socket } from 'ngx-socket-io';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class WebSocketService {
    readonly #sessionReset$ = new Subject<void>();

    /**
     * Emits whenever the authenticated user session is cleared or switched,
     * allowing stateful realtime services (e.g. DeviceService) to purge in-memory data.
     */
    readonly sessionReset$: Observable<void> = this.#sessionReset$.asObservable();

    constructor(private socket: Socket) { }

    /**
     * Connect to the socket server explicitly.
     * Useful when autoConnect is false.
     */
    connect(): void {
        this.socket.connect();
    }

    /**
     * Disconnect from the socket server.
     */
    disconnect(): void {
        this.socket.disconnect();
    }

    /**
     * Forces a fresh WebSocket handshake so the server re-reads the current
     * authenticated session cookie and joins only the new user's tenant rooms.
     */
    reconnect(): void {
        this.socket.disconnect();
        this.socket.connect();
    }

    /**
     * Signals dependent realtime services to clear cached tenant state.
     */
    resetSession(): void {
        this.#sessionReset$.next();
    }

    /**
     * Emit an event to the server.
     * @param eventName Name of the event
     * @param data Payload to send
     */
    emit(eventName: string, data: any): void {
        this.socket.emit(eventName, data);
    }

    /**
     * Listen for an event from the server.
     * Returns an Observable that emits the data payload.
     * @param eventName Name of the event to listen for
     */
    listen<T>(eventName: string): Observable<T> {
        return this.socket.fromEvent(eventName) as Observable<T>;
    }

    /**
     * Check connection status
     */
    get id(): string | undefined {
        return this.socket.ioSocket.id;
    }
}
