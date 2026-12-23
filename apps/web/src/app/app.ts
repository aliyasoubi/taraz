import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TzToastHost } from './shared/ui/toast/toast-host';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, TzToastHost],
  template: '<router-outlet /><tz-toast-host />',
  styles: ':host { display: block; height: 100%; }',
})
export class App {}
