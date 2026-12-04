/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {AppShell} from './app';
import {CompanionProvider} from './state';

export default function App() {
  return (
    <CompanionProvider>
      <AppShell />
    </CompanionProvider>
  );
}
