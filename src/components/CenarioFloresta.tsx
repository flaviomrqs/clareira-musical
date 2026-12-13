"use client";

interface EspecificacaoVagalume {
  id: number;
  left: string;
  top: string;
  tamanho: number;
  cor: string;
  atraso: string;
  duracao: string;
}

interface EspecificacaoFolha {
  id: number;
  left: string;
  tamanho: number;
  cor: string;
  atraso: string;
  duracao: string;
}

// Posições determinísticas evitam divergência de hidratação entre servidor e cliente
const VAGALUMES: EspecificacaoVagalume[] = [
  { id: 1, left: "7%", top: "28%", tamanho: 5, cor: "#F4E285", atraso: "0s", duracao: "6.8s" },
  { id: 2, left: "14%", top: "54%", tamanho: 4, cor: "#C8FF6E", atraso: "-1.9s", duracao: "8.2s" },
  { id: 3, left: "21%", top: "74%", tamanho: 6, cor: "#F4E285", atraso: "-3.2s", duracao: "7.4s" },
  { id: 4, left: "11%", top: "82%", tamanho: 4, cor: "#C8FF6E", atraso: "-4.6s", duracao: "9.1s" },
  { id: 5, left: "26%", top: "24%", tamanho: 4, cor: "#F4E285", atraso: "-2.4s", duracao: "7.8s" },
  { id: 6, left: "34%", top: "16%", tamanho: 5, cor: "#C8FF6E", atraso: "-5.1s", duracao: "8.6s" },
  { id: 7, left: "64%", top: "18%", tamanho: 4, cor: "#F4E285", atraso: "-1.3s", duracao: "7.2s" },
  { id: 8, left: "74%", top: "26%", tamanho: 5, cor: "#C8FF6E", atraso: "-3.8s", duracao: "8.9s" },
  { id: 9, left: "86%", top: "34%", tamanho: 6, cor: "#F4E285", atraso: "-0.7s", duracao: "6.6s" },
  { id: 10, left: "91%", top: "58%", tamanho: 4, cor: "#C8FF6E", atraso: "-4.1s", duracao: "7.9s" },
  { id: 11, left: "80%", top: "76%", tamanho: 5, cor: "#F4E285", atraso: "-2.7s", duracao: "8.4s" },
  { id: 12, left: "68%", top: "84%", tamanho: 4, cor: "#C8FF6E", atraso: "-5.7s", duracao: "7.1s" },
  { id: 13, left: "44%", top: "86%", tamanho: 4, cor: "#F4E285", atraso: "-1.6s", duracao: "9.4s" },
  { id: 14, left: "56%", top: "88%", tamanho: 5, cor: "#C8FF6E", atraso: "-3.9s", duracao: "8.0s" },
  { id: 15, left: "4%", top: "66%", tamanho: 5, cor: "#F4E285", atraso: "-2.1s", duracao: "7.5s" },
  { id: 16, left: "94%", top: "74%", tamanho: 4, cor: "#C8FF6E", atraso: "-6.0s", duracao: "8.7s" },
];

const FOLHAS: EspecificacaoFolha[] = [
  { id: 1, left: "5%", tamanho: 12, cor: "#8AD14B", atraso: "0s", duracao: "15s" },
  { id: 2, left: "12%", tamanho: 10, cor: "#65B23E", atraso: "-5.5s", duracao: "18s" },
  { id: 3, left: "17%", tamanho: 11, cor: "#B2DF56", atraso: "-10.2s", duracao: "16.5s" },
  { id: 4, left: "9%", tamanho: 10, cor: "#D4B84A", atraso: "-13.4s", duracao: "19s" },
  { id: 5, left: "83%", tamanho: 11, cor: "#8AD14B", atraso: "-2.8s", duracao: "16s" },
  { id: 6, left: "88%", tamanho: 12, cor: "#65B23E", atraso: "-8.1s", duracao: "17.5s" },
  { id: 7, left: "93%", tamanho: 10, cor: "#B2DF56", atraso: "-12.6s", duracao: "15.5s" },
  { id: 8, left: "79%", tamanho: 10, cor: "#D4B84A", atraso: "-4.3s", duracao: "19.5s" },
];

// Camada fixa e não interativa com fundo HD responsivo (Desktop 16:9 / Mobile 9:16) e animações leves
export function CenarioFloresta() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#1B3A23]"
    >
      <picture className="block w-full h-full">
        <source
          media="(max-width: 767px) and (orientation: portrait)"
          srcSet="/images/forest-bg-mobile.jpg"
        />
        <img
          src="/images/forest-bg-desktop.jpg"
          alt=""
          decoding="async"
          fetchPriority="high"
          className="forest-bg-image w-full h-full object-cover object-center"
        />
      </picture>

      <div className="forest-sunray forest-sunray-1" />
      <div className="forest-sunray forest-sunray-2" />
      <div className="forest-sunray forest-sunray-3" />

      {VAGALUMES.map((v) => (
        <span
          key={v.id}
          className="forest-firefly"
          style={{
            left: v.left,
            top: v.top,
            width: `${v.tamanho}px`,
            height: `${v.tamanho}px`,
            backgroundColor: v.cor,
            boxShadow: `0 0 ${v.tamanho * 2}px ${v.cor}`,
            animationDelay: v.atraso,
            animationDuration: v.duracao,
          }}
        />
      ))}

      {FOLHAS.map((folha) => (
        <svg
          key={folha.id}
          viewBox="0 0 8 8"
          shapeRendering="crispEdges"
          className="forest-leaf"
          style={{
            left: folha.left,
            width: `${folha.tamanho}px`,
            height: `${folha.tamanho}px`,
            animationDelay: folha.atraso,
            animationDuration: folha.duracao,
          }}
        >
          <rect x="3" y="1" width="3" height="1" fill="#16261B" />
          <rect x="2" y="2" width="4" height="2" fill={folha.cor} />
          <rect x="1" y="3" width="4" height="2" fill={folha.cor} />
          <rect x="2" y="5" width="2" height="1" fill="#3D7D2B" />
          <rect x="1" y="6" width="1" height="1" fill="#16261B" />
        </svg>
      ))}

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(16, 36, 23, 0.04) 35%, rgba(12, 28, 18, 0.28) 100%)",
        }}
      />
    </div>
  );
}
