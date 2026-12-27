import './styles/app.css';
// the bold look (the Tutor page's look on every page), on top of app.css
import './styles/bold.css';
// before the rest: account.js reads it when it loads (the tests leave it out, so no real sign-in service is used)
import './account/firebase-config.ts';
import './app-modules.ts';
import { startShell } from './shell/shell.ts';

startShell();
