"use client";

import { useCallback, useState } from "react";

/** Até 9 dígitos em centavos — R$ 9.999.999,99 (spec 038, RF21). */
const MAX_DIGITOS = 9;

function paraCentavos(valor: number | null | undefined) {
  return valor ? Math.round(valor * 100) : 0;
}

/**
 * Estado do valor digitado no teclado numérico próprio: entrada em
 * centavos (digitar "1", "2", "3" → R$ 1,23).
 */
export function useValorCentavos(inicial?: number | null) {
  const [centavos, setCentavos] = useState(() => paraCentavos(inicial));

  const digitar = useCallback((digitos: string) => {
    setCentavos((atual) => {
      const texto = `${atual === 0 ? "" : atual}${digitos}`.replace(/^0+/, "");
      if (texto.length > MAX_DIGITOS) return atual;
      return Number(texto || "0");
    });
  }, []);

  const apagar = useCallback(() => {
    setCentavos((atual) => Math.floor(atual / 10));
  }, []);

  const definir = useCallback((valor: number | null | undefined) => {
    setCentavos(paraCentavos(valor));
  }, []);

  return { valor: centavos / 100, centavos, digitar, apagar, definir };
}
