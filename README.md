# HAASTIL BITES

A web app for ordering late-night food in university hostels, built with the MERN stack.

**The problem.** HAASTIL BITES is my small food business that delivers to hostels GH-1, GH-11 and GH-12. Orders come in through WhatsApp messages and phone calls, so there is no single place to see what was ordered, what is ready and what is still in stock.

**The solution.** Students order from a live menu and follow their order as it is prepared. The kitchen sees every order in one place, and stock goes down by itself, so the last packet of Maggi can only be sold once.

![The menu page](docs/screenshots/menu.png)

## Features

**Students**

- See the menu, prices and what is sold out, without logging in
- Sign up, log in and place an order for a hostel and room
- Follow the order from Placed to Preparing to Delivered. The page updates every 10 seconds

**Admin (the shop owner)**

- See all orders, filter them by status and move them forward
- Cancel an order that has not been started, which puts its items back in stock
- Add menu items, change prices, add stock and hide items

The screenshots below use made-up customers.

| My orders (student) | Kitchen (admin) |
| --- | --- |
| ![My orders page](docs/screenshots/my-orders.png) | ![Kitchen page](docs/screenshots/kitchen.png) |

## Technologies

| Part | Used |
| --- | --- |
| Frontend | React, React Router, Vite, plain CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Login | JSON Web Tokens, bcryptjs |
| Validation | Zod |
| Tests | Node's built-in test runner |

## Architecture

```mermaid
flowchart LR
  A[React pages] -->|/api requests| B[Express routes]
  B --> C[Login and role checks]
  C --> D[Zod validation]
  D --> E[Controllers]
  E --> F[(MongoDB)]
```

```
client/src
  api.js            every call to the backend
  AuthContext.jsx   who is logged in
  pages/            one file per page
  components/       shared pieces, such as the order slip
  hooks/            loading and refreshing orders
server/src
  routes/           which URL runs which code
  middleware/       login check, validation, error handling
  validators/       rules for incoming data
  controllers/      what each request does
  models/           User, MenuItem and Order
server/tests        API tests
```

### Decisions worth explaining

- **Two students cannot buy the last item.** Checking the stock and then reducing it leaves a gap where both could pass the check. Instead, one database update reduces the stock only if enough is left.
- **An order is all or nothing.** If one item is out of stock, a MongoDB transaction undoes the whole order.
- **The server sets the price.** It calculates the total from the database and ignores any price sent by the browser.
- **Orders keep their own copy of names and prices**, so changing the menu later does not change old orders.
- **An order cannot skip a step.** It can only go from Placed to Preparing to Delivered, or from Placed to Cancelled.
- **Restocking adds to the stock** instead of setting a number, so it cannot overwrite an order made at the same moment.

## API

| Method and path | Who | What it does |
| --- | --- | --- |
| `POST /api/auth/signup` | Anyone | Create a student account |
| `POST /api/auth/login` | Anyone | Log in |
| `GET /api/auth/me` | Logged in | Current user |
| `GET /api/menu` | Anyone | Items on sale |
| `GET /api/menu/all` | Admin | All items, including hidden ones |
| `POST /api/menu` | Admin | Add an item |
| `PATCH /api/menu/:id` | Admin | Edit or hide an item |
| `POST /api/menu/:id/restock` | Admin | Add stock |
| `POST /api/orders` | Logged in | Place an order |
| `GET /api/orders/mine` | Logged in | My orders |
| `GET /api/orders?status=placed` | Admin | All orders, with an optional filter |
| `PATCH /api/orders/:id/status` | Admin | Move an order to its next status |

Errors always have the same shape: `{ "message": "...", "errors": { "field": "..." } }`, where `errors` is only included for invalid form fields.

## Setup

You need [Node.js](https://nodejs.org) 22.12 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. A local MongoDB also works, but only as a replica set, because orders use transactions.

1. Get the code:

   ```
   git clone https://github.com/lavnish-1/haastil-bites.git
   cd haastil-bites
   ```

2. Install the packages:

   ```
   cd server
   npm install
   cd ../client
   npm install
   ```

3. In the `server` folder, copy `.env.example` to a new file called `.env` and fill it in:

   | Setting | Value |
   | --- | --- |
   | `PORT` | `5000` |
   | `MONGO_URI` | Your Atlas connection string, with `/haastil-bites` as the database name |
   | `JWT_SECRET` | Any long random text. The file shows a command that creates one |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin login you want. The password needs 8 or more characters |

4. In the `server` folder, create the admin account and the menu:

   ```
   npm run seed
   ```

**If it cannot connect to MongoDB,** add your current IP address in Atlas under Network Access.

## Run

Use two terminals.

```
cd server
npm run dev
```

```
cd client
npm run dev
```

Open http://localhost:5173. To be a student and the admin at the same time, use a normal window and a private window.

## Tests

```
cd server
npm test
```

There are 29 API tests. They use a separate `haastil-bites-test` database, so they never touch the real data. Among other things, they check that:

- two orders for the last item at the same moment give one success and one "not enough stock"
- a failed order leaves all stock unchanged
- cancelling the same order twice at the same moment returns the stock only once
- a price sent by the browser is ignored
- students cannot use admin routes or sign up as an admin

I tested the pages by hand: signing up, ordering, and moving an order through to Delivered with a student and an admin window open together.

## How I used Code0

I used Code0 to understand the code, build a feature and fix a test. For the orders feature it had to show me a plan, and it could not change any code until I approved it.

**1. Understanding the signup flow**

- **Asked:** Trace a signup from the route to the database.
- **How it helped:** It listed each file in order and pointed out that the unique index on email stops duplicate accounts.
- **What I verified:** It said it had not opened `HttpError.js`, so I read that file myself and confirmed that it carries the status code to the error handler.
- **Outcome:** The trace was correct.

**2. Planning and building the orders API**

- **Asked:** Plan an orders feature with five rules for stock, prices and status, and show me the plan before writing code.
- **How it helped:** It wrote the plan, then the model, validation, controller, routes and tests.
- **What I verified:** I reviewed the plan with Claude's help and we found four gaps. For example, the check for duplicate items compared ids as plain text, so the same id in capital letters would get past it. I sent the plan back with four changes before any code was written.
- **Outcome:** The orders API, with 14 new tests. The [first plan](docs/orders-plan.md) and the [approved plan](docs/orders-plan-final.md) are both in this repository.

**3. Fixing a test that passed by luck**

- **Asked:** Fix the "my orders" test.
- **How it helped:** All the tests had passed, but a review with Claude showed that this one assumed the same student always wins the race for the last item. Code0 rewrote it to use a new student with their own orders.
- **What I verified:** I read the change before allowing it and ran the full test suite again.
- **Outcome:** The result no longer depends on which order arrives first.

### Other AI help

I also used Claude. It wrote most of the login, menu and React code, and helped me review Code0's plan and tests. I ran and tested the app myself.

## Known limitations

- Delivery charges are not added to the total yet.
- Payment is not part of the app.
- Students cannot cancel an order themselves. They have to ask the kitchen.
- The app accepts orders at any time, not only during opening hours.
- Pages check for updates every 10 seconds, so changes are not instant.
- The login token is kept in the browser's local storage, which a malicious script on the page could read. A secure cookie would be safer.
- There is no limit on repeated login attempts, and order lists are not split into pages.
- The React pages do not have automated tests.
