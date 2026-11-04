import { Chatbot } from "@src/Components/organisms/Chatbot";

export default function Page() {
  return (
    <main className="grid min-h-svh place-items-center px-5 py-10">
      <div className="flex w-full max-w-2xl flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-700">
        <h1 className="font-heading text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
          My first AI chatbot
        </h1>
        <Chatbot />
      </div>
    </main>
  );
}
