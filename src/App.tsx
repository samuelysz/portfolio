import { useEffect } from "react";
import { Cabecalho } from "@/components/secoes/Cabecalho";
import { Hero } from "@/components/secoes/Hero";
import { Experiencia } from "@/components/secoes/Experiencia";
import { Projetos } from "@/components/secoes/Projetos";
import { Formacao } from "@/components/secoes/Formacao";
import { Contato } from "@/components/secoes/Contato";
import { iniciarAnimacoes } from "@/lib/animacoes";

export default function App() {
  useEffect(() => {
    iniciarAnimacoes();
  }, []);

  return (
    <>
      <Cabecalho />
      <main>
        <Hero />
        <Experiencia />
        <Projetos />
        <Formacao />
      </main>
      <Contato />
    </>
  );
}
