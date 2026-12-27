import { createComponent } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

/** Suelta el hilo: lo que la persona toque entra antes que el paso siguiente. */
const respiro = () => new Promise<void>((r) => setTimeout(r));

// en tres tareas, para que un celular lento respire entre ellas: los servicios; las piezas de la pagina, aparte; y ponerlas ya con su texto
async function arrancar() {
  const app = await createApplication(appConfig);
  await respiro();
  const host = document.createElement('app-root');
  const pagina = createComponent(App, { environmentInjector: app.injector, hostElement: host });
  await respiro();
  document.querySelector('app-root')!.replaceWith(host);
  app.attachView(pagina.hostView);
  app.tick();
}
arrancar().catch((err) => console.error(err));
