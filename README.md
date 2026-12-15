# Spicy Cravings — Frontend

**Spicy Cravings** is an online food ordering website. Users browse the menu, filter it, add dishes to a cart, place orders and look back at their order history. They can sign in with a username and password, or with their Google account.

- **Live site:** https://spicy-cravings.vercel.app
- **Backend repo:** https://github.com/prasanth-p8/Spicy_Cravings_Backend

## Features

- **Sign in your way:** register with a username and password, or use **Sign in with Google**. Google users see their Google profile photo as their avatar.
- **Menu:** search, filter by category or veg / non-veg / egg, and change quantities right on the menu cards.
- **Cart and checkout:** a delivery location, an order confirmation step, and a thank-you popup with the order number.
- **Order history:** every past order with its items, totals, delivery location and date.
- **Profile:** account details and logout.
- **Animated design:**
  - page and scroll-in animations
  - hover effects on cards and buttons
  - a gradient header with an animated nav bar
  - frosted-glass login and register pages
  - animated popups

  Animations turn off for users whose system asks for reduced motion.
- **Responsive:** works on phones, tablets and desktops, with a slide-in menu on small screens.

## Tech stack

| Area | Used |
| --- | --- |
| UI | React 18 (Create React App) |
| Routing | React Router v5 |
| Styling | SCSS, CSS animations |
| Google sign-in | `@react-oauth/google` (Google Identity Services) |
| Other | js-cookie, date-fns, react-icons, react-slick, reactjs-popup, react-player |
| Hosting | Vercel |

## Getting started

### Prerequisites

- Node.js 18 or newer
- The [backend](https://github.com/prasanth-p8/Spicy_Cravings_Backend) running locally, if you want to work against your own API

### Install

```bash
git clone https://github.com/prasanth-p8/spicy_cravings.git
cd spicy_cravings
npm install
```

### Environment variables (optional)

The site uses the live backend by default. To use a local backend instead, create `.env.development.local` (git-ignored) in the project folder:

```bash
REACT_APP_API_URL=http://localhost:3000
PORT=3001
```

| Variable | Default | What it is |
| --- | --- | --- |
| `REACT_APP_API_URL` | `https://spicy-carvings-backend.onrender.com` | Backend address |
| `REACT_APP_GOOGLE_CLIENT_ID` | the Spicy Cravings client ID | Google OAuth client ID |
| `PORT` | `3000` | Dev server port. Use `3001` when the backend runs on `3000`. |

Restart `npm start` after changing these. Create React App reads them only at start-up, and at build time on Vercel.

### Run

```bash
npm start        # dev server, http://localhost:3001 with the file above
npm run build    # production build in /build
```

## Google sign-in setup

1. In [Google Cloud Console](https://console.cloud.google.com), go to **Google Auth Platform**.
2. Create a **Web application** client.
3. Add every address the site runs on to **Authorized JavaScript origins**, for example `http://localhost:3001` and `https://spicy-cravings.vercel.app`.
4. Publish the app under **Audience**. Until you do, only listed test users can sign in.

No billing or client secret is needed.

## Pages

| Route | Page | Login needed |
| --- | --- | --- |
| `/login` | Login (password or Google) | |
| `/register` | Register (form or Google) | |
| `/` | Home | Yes |
| `/menu` | Menu | Yes |
| `/cart` | Cart and checkout | Yes |
| `/order-history` | Order history | Yes |
| `/profile` | Profile and logout | Yes |
| `/about` | About us | Yes |
| `/not-found` | 404 page | |

## Project structure

```
src/
  config.js            backend URL and Google client ID
  styles/global.scss   shared animations, scroll-reveal and site-wide styles
  App.scss             colours, mixins and shared button styles
  components/
    GoogleSignIn/      Google button used on Login and Register
    UserAvatar/        Google photo or default avatar, with a fallback
    RevealOnScroll/    adds the scroll-in animation to elements as they appear
    Header, Footer, Home, Menu, Cart, CartSummary, OrderHistory, Profile, ...
```

To make an element animate in on scroll, give it the class `reveal`, `reveal-left`, `reveal-right` or `reveal-zoom`. Add a `--reveal-delay` style to stagger items.

## Deploying on Vercel

Import the repository into Vercel. It detects Create React App on its own. Set `REACT_APP_API_URL` only if you use a backend other than the default.
