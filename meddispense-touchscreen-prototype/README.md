# MedDispense touchscreen prototype

Clickable 800 × 480 prototype of the MedDispense touchscreen, plus a **How it works** page with diagrams of the five systems in the device.

```sh
npm install
npm run dev      # http://localhost:8080  (How it works: http://localhost:8080/#how)
npx bun test     # prototype rules
```

| Page | What it shows |
| --- | --- |
| Touchscreen demo | Caregiver and patient screens. All results are fixed examples; no robot or AI model is connected. |
| How it works | Voice Reminder, Sign-in and Child Lock, Dispensing Core, Pill Cup Check, Wellbeing Check: the problem each solves, a diagram, and a button that opens the matching demo screen. |

Where things live: screens in `src/pages/Index.tsx`, `src/components/Setup.tsx`, `src/components/Wellbeing.tsx`; diagrams in `src/components/HowItWorks.tsx` with text in `src/lib/systems.ts`; touchscreen styles in `src/device.css`; rules and design tokens in `src/lib/meddispense.ts`; cup-check photos in `public/cup` (frames from the training set in `../Meddispense`).

---

## Lovable project

## Project info

**URL**: https://lovable.dev/projects/1fca42b0-3baf-4b49-87a0-19e7688bf946

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/1fca42b0-3baf-4b49-87a0-19e7688bf946) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/1fca42b0-3baf-4b49-87a0-19e7688bf946) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
