

export const AnalisisGlobalCorners = (encuentros = []) => {

    const ofensivos = [
        "juego_interior",
        "juego_directo",
        "juego_exterior",
        "contraataque"
    ];

    const defensivos = [
        "presion_alta",
        "bloque_medio",
        "bloque_bajo"
    ];

    // 1. Obtener observaciones válidas de cada equipo
    const observaciones = [];

    encuentros.forEach((partido) => {

        const cornersLocal = Number(partido.cornersteam1);
        const cornersVisitante = Number(partido.cornersteam2);

        if (
            partido.cornersteam1 !== null &&
            partido.cornersteam1 !== undefined &&
            partido.cornersteam1 !== "" &&
            Number.isFinite(cornersLocal)
        ) {
            observaciones.push({
                ofensivo: partido.estiloofteam1,
                defensivo: partido.estilodefteam2,
                corners: cornersLocal
            });
        }

        if (
            partido.cornersteam2 !== null &&
            partido.cornersteam2 !== undefined &&
            partido.cornersteam2 !== "" &&
            Number.isFinite(cornersVisitante)
        ) {
            observaciones.push({
                ofensivo: partido.estiloofteam2,
                defensivo: partido.estilodefteam1,
                corners: cornersVisitante
            });
        }
    });

    // 2. Calcular media global
    const totalGlobal = observaciones.reduce(
        (total, obs) => total + obs.corners, 0
    );

    const mediaGlobal = observaciones.length
        ? totalGlobal / observaciones.length
        : 0;

    // 3. Analizar las 12 combinaciones
    const comparacion = [];

    const referencia = 10;

    ofensivos.forEach((ofensivo) => {
        defensivos.forEach((defensivo) => {

            const registros = observaciones.filter(
                obs =>
                    obs.ofensivo === ofensivo &&
                    obs.defensivo === defensivo
            );

            const muestras = registros.length;

            const totalCorners = registros.reduce(
                (total, obs) => total + obs.corners, 0
            );

            const mediaReal = muestras
                ? totalCorners / muestras
                : 0;

            // Ajuste estadístico hacia la media global
            const mediaAjustada = muestras
                ? (
                    totalCorners + mediaGlobal * referencia
                ) / (muestras + referencia)
                : mediaGlobal;

            const diferencia = mediaAjustada - mediaGlobal;

            const diferenciaPorcentual = mediaGlobal
                ? (diferencia / mediaGlobal) * 100
                : 0;

            let fiabilidad = "Muy baja";

            if (muestras >= 20) fiabilidad = "Alta";
            else if (muestras >= 10) fiabilidad = "Media";
            else if (muestras >= 5) fiabilidad = "Baja";

            comparacion.push({
                ofensivo,
                defensivo,
                muestras,
                totalCorners,

                mediaReal: Number(mediaReal.toFixed(2)),
                mediaAjustada: Number(mediaAjustada.toFixed(2)),

                mediaGlobal: Number(mediaGlobal.toFixed(2)),

                diferencia: Number(diferencia.toFixed(2)),

                diferenciaPorcentual:
                    Number(diferenciaPorcentual.toFixed(2)),

                fiabilidad
            });

        });
    });

    return {
        mediaGlobal: Number(mediaGlobal.toFixed(2)),
        totalObservaciones: observaciones.length,
        comparacion
    };
};




export const AnalisisCornersPorNivel = (encuentros = []) => {

    const niveles = [1, 2, 3, 4, 5];
    const referencia = 10;

    const observaciones = [];

    // 1. Recopilar enfrentamientos válidos
    encuentros.forEach((partido) => {

        const nivelLocal = Number(partido.team1?.puntuacion);
        const nivelVisitante = Number(partido.team2?.puntuacion);

        const cornersLocal = Number(partido.cornersteam1);
        const cornersVisitante = Number(partido.cornersteam2);

        if (
            !Number.isInteger(nivelLocal) ||
            !Number.isInteger(nivelVisitante) ||
            nivelLocal < 1 || nivelLocal > 5 ||
            nivelVisitante < 1 || nivelVisitante > 5 ||
            partido.cornersteam1 == null ||
            partido.cornersteam2 == null ||
            partido.cornersteam1 === "" ||
            partido.cornersteam2 === "" ||
            !Number.isFinite(cornersLocal) ||
            !Number.isFinite(cornersVisitante)
        ) return;

        // Ordenar niveles de menor a mayor
        const nivelInferior = Math.min(nivelLocal, nivelVisitante);
        const nivelSuperior = Math.max(nivelLocal, nivelVisitante);

        // Asignar correctamente los córners a cada nivel
        const cornersInferior =
            nivelLocal <= nivelVisitante
                ? cornersLocal
                : cornersVisitante;

        const cornersSuperior =
            nivelLocal > nivelVisitante
                ? cornersLocal
                : cornersVisitante;

        observaciones.push({
            nivelInferior,
            nivelSuperior,
            cornersInferior,
            cornersSuperior,
            totalCorners: cornersLocal + cornersVisitante
        });
    });

    // 2. Calcular media global por equipo
    const totalGlobal = observaciones.reduce(
        (total, obs) =>
            total + obs.cornersInferior + obs.cornersSuperior,
        0
    );

    const mediaGlobal = observaciones.length
        ? totalGlobal / (observaciones.length * 2)
        : 0;

    // 3. Analizar las 15 combinaciones de niveles
    const comparacion = [];

    niveles.forEach((inferior) => {
        niveles.forEach((superior) => {

            // Evitar duplicar parejas
            if (inferior > superior) return;

            const registros = observaciones.filter(
                obs =>
                    obs.nivelInferior === inferior &&
                    obs.nivelSuperior === superior
            );

            const muestras = registros.length;

            const totalInferior = registros.reduce(
                (total, obs) => total + obs.cornersInferior, 0
            );

            const totalSuperior = registros.reduce(
                (total, obs) => total + obs.cornersSuperior, 0
            );

            const totalCorners = totalInferior + totalSuperior;

            const mediaInferior = muestras
                ? totalInferior / muestras
                : 0;

            const mediaSuperior = muestras
                ? totalSuperior / muestras
                : 0;

            // Ajuste estadístico hacia la media global
            const mediaInferiorAjustada = muestras
                ? (
                    totalInferior + mediaGlobal * referencia
                ) / (muestras + referencia)
                : 0;

            const mediaSuperiorAjustada = muestras
                ? (
                    totalSuperior + mediaGlobal * referencia
                ) / (muestras + referencia)
                : 0;

            const diferencia =
                mediaInferiorAjustada - mediaSuperiorAjustada;

            const mediaTotal = muestras
                ? totalCorners / muestras
                : 0;

            let fiabilidad = "Muy baja";

            if (muestras >= 20) fiabilidad = "Alta";
            else if (muestras >= 10) fiabilidad = "Media";
            else if (muestras >= 5) fiabilidad = "Baja";

            comparacion.push({
                nivelInferior: inferior,
                nivelSuperior: superior,

                muestras,

                totalCorners,

                mediaInferior: Number(mediaInferior.toFixed(2)),
                mediaSuperior: Number(mediaSuperior.toFixed(2)),

                mediaInferiorAjustada:
                    Number(mediaInferiorAjustada.toFixed(2)),

                mediaSuperiorAjustada:
                    Number(mediaSuperiorAjustada.toFixed(2)),

                mediaTotal: Number(mediaTotal.toFixed(2)),

                diferencia: Number(diferencia.toFixed(2)),

                fiabilidad
            });

        });
    });

    return {
        mediaGlobal: Number(mediaGlobal.toFixed(2)),
        totalObservaciones: observaciones.length,
        comparacion
    };
};


