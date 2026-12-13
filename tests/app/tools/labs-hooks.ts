/* What the tool pages leave on the page for tests (main.__calc, main.__geo, main.__geoTap…): the state a tool
   draws as pictures, and taps at grid points, where nothing on screen can be read or pressed by name. */
import { main } from '../helpers.ts';

/** a tool page's test hook on main, typed as the test reads it */
export const hook = <T>(name: string): T => (main() as unknown as Record<string, T>)[name]!;
