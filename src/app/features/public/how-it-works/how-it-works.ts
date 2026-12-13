import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'hta-how-it-works',
  imports: [CommonModule, ButtonModule],
  templateUrl: './how-it-works.html',
  styleUrl: './how-it-works.css',
})
export class HowItWorks implements OnInit, OnDestroy {
  activeStep = signal(0);
  intervalId?: ReturnType<typeof setInterval>;

  steps = [
    {
      id: 0,
      title: '1. Enchufa y Conecta',
      desc: 'Sin cables complejos. Solo conecta tu Hestia Hub a la corriente y a tu red Wi-Fi. Nuestros dispositivos usan tecnología Plug & Play.',
      icon: 'pi-bolt',
      screenTitle: 'Buscando...',
      screenIcon: 'pi-spin pi-spinner',
      screenStatus: 'Escaneando red local'
    },
    {
      id: 1,
      title: '2. Detección Automática',
      desc: 'La app reconocerá instantáneamente tus luces, cerraduras y sensores cercanos. Solo dales un nombre y asígnales una habitación.',
      icon: 'pi-wifi',
      screenTitle: '¡Dispositivo Hallado!',
      screenIcon: 'pi-check-circle',
      screenStatus: 'Luz Living • Agregada'
    },
    {
      id: 2,
      title: '3. Crea tu Magia',
      desc: 'Configura reglas simples como "Si me voy, apaga todo". Hestia aprende de tus hábitos para sugerirte ahorros.',
      icon: 'pi-sparkles',
      screenTitle: 'Rutina Activa',
      screenIcon: 'pi-sun',
      screenStatus: 'Modo "Buenos Días"'
    }
  ];

  ngOnInit(): void {
    this.startAutoPlay();
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  startAutoPlay(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.intervalId = setInterval(() => {
      this.activeStep.update((current) => (current + 1) % this.steps.length);
    }, 4000);
  }

  manualSelect(index: number): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
    this.activeStep.set(index);
  }
}
