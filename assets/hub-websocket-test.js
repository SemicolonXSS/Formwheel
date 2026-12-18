/* FORM ALL 100 — opt-in Hub transport experiment. Not imported by the normal Hub. */
import { forceWebSockets } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
export * from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

// Runs before dependent modules initialize the database. No Firebase config or Rules changes.
if (new URLSearchParams(location.search).get('fw_transport') === 'websocket') {
  try {
    forceWebSockets();
    console.info('Formwheel: WebSocket test mode enabled. Remove fw_transport from the URL to restore the normal transport.');
  } catch (error) {
    console.warn('Formwheel: WebSocket test could not initialize; existing transport remains active.', error);
  }
}
