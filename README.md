# myCinima — 3D Seat Booking

A responsive React cinema seat booking interface with a perspective theater layout inspired by the supplied reference image.

## Run in VS Code

1. Install Node.js (18 or newer).
2. Extract this folder and open it in VS Code.
3. In the integrated terminal run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite.

## Deploy to GitHub Pages

In the repository settings, go to **Pages** and set the build and deployment
source to **GitHub Actions**. The workflow deploys the Vite production build
from `dist` whenever a commit is pushed to `main`.

## Features

- Interactive, perspective cinema seat map
- Available, unavailable, selected, love nest and accessible seat states
- Live ticket total and selected seat summary
- Film details panel and checkout preview
- Responsive desktop and mobile layouts

This is a front-end demo. Connect the Continue action to your booking/payment API to take real reservations.
