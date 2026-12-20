import type { Routes } from '@angular/router';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';

// The pages set their own title, in the language chosen on them.
export const loginRoutes = [{ path: '', component: LoginComponent }] satisfies Routes;
export const registerRoutes = [{ path: '', component: RegisterComponent }] satisfies Routes;
