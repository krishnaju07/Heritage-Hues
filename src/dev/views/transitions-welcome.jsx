import { WelcomeDoor } from '@/app/transitions/WelcomeDoor.jsx';

/** Lab: the welcome door over a stand-in page. Open with &welcome=1 to replay it. */
export default function TransitionsWelcomeView() {
  return (
    <main className="min-h-dvh bg-app p-16">
      <p className="type-eyebrow text-accent-text">Hues Collection 1</p>
      <h1 className="type-serif mt-4 text-display text-headline">
        Where <em>Ajrakh</em> meets Kalamkari
      </h1>
      <WelcomeDoor />
    </main>
  );
}
