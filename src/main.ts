import { createApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// en dos tareas: primero los servicios y despues la pagina, para que un celular lento respire entre ambas
createApplication(appConfig)
  .then((app) => new Promise<typeof app>((r) => setTimeout(() => r(app))))
  .then((app) => app.bootstrap(App))
  .catch((err) => console.error(err));
