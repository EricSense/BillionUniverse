import { Console } from "@/components/Console";
import { Header } from "@/components/Header";

export default function HomePage() {
  return (
    <>
      <Header active="console" />
      <main className="shell">
        <Console />
      </main>
    </>
  );
}
