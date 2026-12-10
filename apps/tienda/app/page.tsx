import HeroInicio from "@/components/inicio/HeroInicio";

// La home: por ahora, sólo el hero (las dos puertas: tienda y a pedido).
// El único h1 de la página es el logo, adentro del hero (components/compartido/Marca).
export default function Home() {
  return (
    <main>
      <HeroInicio />
    </main>
  );
}
