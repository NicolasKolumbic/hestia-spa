import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { WeatherService } from './weather.service';
import { WebSocketService } from './websocket.service';
import { WeatherTimeStampDto } from '@core/domain/dtos/weather/weather-timestamp.dto';

describe('WeatherService (HESTIA-BUG-036)', () => {
    let service: WeatherService;
    let connectSubject: Subject<void>;
    let weatherSubject: Subject<WeatherTimeStampDto>;
    let mockWsService: {
        connect: jasmine.Spy;
        emit: jasmine.Spy;
        listen: jasmine.Spy;
    };

    beforeEach(() => {
        connectSubject = new Subject<void>();
        weatherSubject = new Subject<WeatherTimeStampDto>();

        mockWsService = {
            connect: jasmine.createSpy('connect'),
            emit: jasmine.createSpy('emit'),
            listen: jasmine.createSpy('listen').and.callFake((event: string) => {
                if (event === 'connect') return connectSubject.asObservable();
                if (event === 'weather_update') return weatherSubject.asObservable();
                return of();
            }),
        };

        TestBed.configureTestingModule({
            providers: [
                WeatherService,
                { provide: WebSocketService, useValue: mockWsService },
            ],
        });

        service = TestBed.inject(WeatherService);
    });

    it('subscribes on start, re-subscribes on WebSocket reconnect, and cleans up on unsubscribe', () => {
        const coords = { lat: -34.6037, lon: -58.3816 };
        const sub = service.watchWeather(coords.lat, coords.lon).subscribe();

        expect(mockWsService.connect).toHaveBeenCalledTimes(1);
        expect(mockWsService.emit).toHaveBeenCalledWith('subscribe_weather', coords);

        // Simulate Socket.IO reconnect
        connectSubject.next();
        connectSubject.next();

        const subscribeCalls = mockWsService.emit.calls
            .allArgs()
            .filter(([event]) => event === 'subscribe_weather');
        expect(subscribeCalls.length).toBe(3);

        // Teardown unsubscribes and stops re-subscribing on future reconnects
        sub.unsubscribe();
        expect(mockWsService.emit).toHaveBeenCalledWith('unsubscribe_weather', coords);

        const countBefore = mockWsService.emit.calls.count();
        connectSubject.next();
        expect(mockWsService.emit.calls.count()).toBe(countBefore);
    });
});
