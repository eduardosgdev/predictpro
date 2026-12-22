
// @ts-nocheck

// ==========================================
// 1. NORMALIZAR HISTORIAL
// ==========================================

export function normalizarHistorial(historial, equipoId) {

    return historial.map(partido => {

        const idTeam1 = String(
            partido.team1?._id ?? partido.team1
        );

        const idTeam2 = String(
            partido.team2?._id ?? partido.team2
        );

        const idObjetivo = String(equipoId);

        const esTeam1 = idTeam1 === idObjetivo;
        const esTeam2 = idTeam2 === idObjetivo;

        if (!esTeam1 && !esTeam2) return null;

        const rival = esTeam1
            ? partido.team2
            : partido.team1;

        const golesFavor = Number(
            (esTeam1 ? partido.golesteam1 : partido.golesteam2) ?? 0
        );

        const golesContra = Number(
            (esTeam1 ? partido.golesteam2 : partido.golesteam1) ?? 0
        );

        const cornersFavor = Number(
            (esTeam1 ? partido.cornersteam1 : partido.cornersteam2) ?? 0
        );

        const cornersContra = Number(
            (esTeam1 ? partido.cornersteam2 : partido.cornersteam1) ?? 0
        );

        return {
            partidoId: partido._id,

            rivalId: esTeam1 ? idTeam2 : idTeam1,
            nombreRival: rival?.nombre ?? "Desconocido",

            puntuacionRival: Number(rival?.puntuacion ?? 0),

            golesFavor,
            golesContra,

            cornersFavor,
            cornersContra,

            resultado:
                golesFavor > golesContra
                    ? "victoria"
                    : golesFavor < golesContra
                        ? "derrota"
                        : "empate",

            // Estilos del equipo analizado
            estiloOfensivoPropio: esTeam1
                ? partido.estiloofteam1
                : partido.estiloofteam2,

            estiloDefensivoPropio: esTeam1
                ? partido.estilodefteam1
                : partido.estilodefteam2,

            // Estilos del rival
            estiloOfensivoRival: esTeam1
                ? partido.estiloofteam2
                : partido.estiloofteam1,

            estiloDefensivoRival: esTeam1
                ? partido.estilodefteam2
                : partido.estilodefteam1
        };

    }).filter(Boolean);
}


// ==========================================
// 2. CALCULAR ESTADÍSTICAS DE UN GRUPO
// ==========================================

function calcularEstadisticas(partidos) {

    const total = partidos.length;

    const victorias = partidos.filter(
        p => p.resultado === "victoria"
    ).length;

    const empates = partidos.filter(
        p => p.resultado === "empate"
    ).length;

    const derrotas = partidos.filter(
        p => p.resultado === "derrota"
    ).length;

    const golesFavor = partidos.reduce(
        (suma, p) => suma + p.golesFavor, 0
    );

    const golesContra = partidos.reduce(
        (suma, p) => suma + p.golesContra, 0
    );

    const cornersFavor = partidos.reduce(
        (suma, p) => suma + p.cornersFavor, 0
    );

    const cornersContra = partidos.reduce(
        (suma, p) => suma + p.cornersContra, 0
    );

    return {
        total,

        resultados: {
            victorias,
            empates,
            derrotas
        },

        porcentajeVictorias: total
            ? victorias / total * 100
            : 0,

        goles: {
            totalFavor: golesFavor,
            totalContra: golesContra,

            promedioFavor: total
                ? golesFavor / total
                : 0,

            promedioContra: total
                ? golesContra / total
                : 0
        },

        corners: {
            totalFavor: cornersFavor,
            totalContra: cornersContra,

            promedioFavor: total
                ? cornersFavor / total
                : 0,

            promedioContra: total
                ? cornersContra / total
                : 0
        }
    };
}


// ==========================================
// 3. ANALIZAR COMPORTAMIENTO POR ESTILOS
//    SIEMPRE CONTRA RIVALES DE 2 A 5 ESTRELLAS
// ==========================================

export function analizarComportamientoPorEstilo(
    historial,
    soloCincoEstrellas = false
) {

    const estilosDefensivos = [
        "presion_alta",
        "bloque_medio",
        "bloque_bajo"
    ];

    const estilosOfensivos = [
        "juego_interior",
        "juego_directo",
        "juego_exterior",
        "contraataque"
    ];

    // Filtro obligatorio: rivales de 2 a 5 estrellas
    // El parámetro anterior se conserva por compatibilidad.
    const partidosFiltrados = historial.filter(partido => {

        const puntuacion = Number(partido.puntuacionRival);

        return puntuacion >= 2 && puntuacion <= 5;
    });


    // ==========================================
    // AGRUPAR POR ESTILO DEFENSIVO DEL RIVAL
    // ==========================================

    const porEstiloDefensivoRival =
        estilosDefensivos.map(estilo => {

            const partidos = partidosFiltrados.filter(
                p => p.estiloDefensivoRival === estilo
            );

            return {
                estilo,
                ...calcularEstadisticas(partidos)
            };
        });


    // ==========================================
    // AGRUPAR POR ESTILO OFENSIVO DEL RIVAL
    // ==========================================

    const porEstiloOfensivoRival =
        estilosOfensivos.map(estilo => {

            const partidos = partidosFiltrados.filter(
                p => p.estiloOfensivoRival === estilo
            );

            return {
                estilo,
                ...calcularEstadisticas(partidos)
            };
        });


    // ==========================================
    // AGRUPAR POR COMBINACIÓN DE ESTILOS
    // ==========================================

    const porCombinacionRival = [];

    estilosOfensivos.forEach(estiloOfensivo => {

        estilosDefensivos.forEach(estiloDefensivo => {

            const partidos = partidosFiltrados.filter(
                p =>
                    p.estiloOfensivoRival === estiloOfensivo &&
                    p.estiloDefensivoRival === estiloDefensivo
            );

            porCombinacionRival.push({
                estiloOfensivo,
                estiloDefensivo,
                ...calcularEstadisticas(partidos)
            });
        });
    });


    return {
        totalPartidos: partidosFiltrados.length,

        filtroPuntuacion: {
            minimo: 2,
            maximo: 5
        },

        porEstiloDefensivoRival,

        porEstiloOfensivoRival,

        porCombinacionRival
    };
}


// ==========================================
// 4. ANÁLISIS CONTRA RIVALES DE 2 A 5 ESTRELLAS
// ==========================================

export function analizarContraCincoEstrellas(historial) {

    const partidos = historial.filter(partido => {

        const puntuacion = Number(partido.puntuacionRival);

        return puntuacion >= 2 && puntuacion <= 5;
    });

    return calcularEstadisticas(partidos);
}


// ==========================================
// 5. PRONÓSTICO DE UN ENFRENTAMIENTO ESPECÍFICO
// ==========================================

// Distribución de Poisson
function calcularPoisson(lambda) {

    const probabilidades = [];

    let probabilidad = Math.exp(-lambda);
    probabilidades.push(probabilidad);

    for (let i = 1; i <= 30; i++) {

        probabilidad = probabilidad * lambda / i;

        probabilidades.push(probabilidad);
    }

    // Normalizamos para que la suma sea 1
    const suma = probabilidades.reduce(
        (a, b) => a + b, 0
    );

    return probabilidades.map(p => p / suma);
}


// ==========================================
// CALCULAR PROBABILIDADES DEL ENCUENTRO
// ==========================================

function calcularProbabilidadesResultado(
    golesLocal,
    golesVisitante
) {

    const poissonLocal = calcularPoisson(golesLocal);
    const poissonVisitante = calcularPoisson(golesVisitante);

    let victoriaLocal = 0;
    let empate = 0;
    let victoriaVisitante = 0;

    let masDe15Goles = 0;
    let masDe25Goles = 0;
    let masDe35Goles = 0;

    let ambosMarcan = 0;

    poissonLocal.forEach((probLocal, golesL) => {

        poissonVisitante.forEach((probVisitante, golesV) => {

            const probabilidad = probLocal * probVisitante;
            const golesTotales = golesL + golesV;

            // Resultado del encuentro
            if (golesL > golesV) {

                victoriaLocal += probabilidad;

            } else if (golesL === golesV) {

                empate += probabilidad;

            } else {

                victoriaVisitante += probabilidad;
            }

            // Mercados de goles
            if (golesTotales >= 2) {
                masDe15Goles += probabilidad;
            }

            if (golesTotales >= 3) {
                masDe25Goles += probabilidad;
            }

            if (golesTotales >= 4) {
                masDe35Goles += probabilidad;
            }

            // Ambos equipos marcan
            if (golesL > 0 && golesV > 0) {
                ambosMarcan += probabilidad;
            }
        });
    });

    return {
        victoriaLocal: victoriaLocal * 100,
        empate: empate * 100,
        victoriaVisitante: victoriaVisitante * 100,

        masDe15Goles: masDe15Goles * 100,
        masDe25Goles: masDe25Goles * 100,
        masDe35Goles: masDe35Goles * 100,

        ambosMarcan: ambosMarcan * 100,
        ambosNoMarcan: (1 - ambosMarcan) * 100
    };
}


// ==========================================
// PROBABILIDAD DE SUPERAR UNA LÍNEA DE CÓRNERS
// ==========================================

function probabilidadMasDeCorners(lambda, linea) {

    const poisson = calcularPoisson(lambda);

    const minimo = Math.floor(linea) + 1;

    const probabilidad = poisson
        .slice(minimo)
        .reduce((suma, valor) => suma + valor, 0);

    return probabilidad * 100;
}


// ==========================================
// COMBINAR HISTORIAL GENERAL Y TÁCTICO
// ==========================================


function combinarEstadisticas(general, tactica, nivel) {

    const K = 10;

    // ==========================================
    // 1. DISTRIBUCIÓN DE PESOS
    // ==========================================

    // El nivel del rival tendrá un peso fijo del 70%
    // siempre que exista muestra disponible.

    const pesoNivel = nivel.total > 0 ? 0.70 : 0;

    // El porcentaje restante se distribuye
    // entre general y táctico.

    const pesoRestante = 1 - pesoNivel;

    const factorTactico = tactica.total / (tactica.total + K);

    const pesoTactico = pesoRestante * factorTactico;
    const pesoGeneral = pesoRestante - pesoTactico;

    // ==========================================
    // 2. PORCENTAJES GENERALES
    // ==========================================

    const porcentajesGeneral = {
        victoria: general.total
            ? general.resultados.victorias / general.total * 100
            : 0,

        empate: general.total
            ? general.resultados.empates / general.total * 100
            : 0,

        derrota: general.total
            ? general.resultados.derrotas / general.total * 100
            : 0
    };

    // ==========================================
    // 3. PORCENTAJES TÁCTICOS
    // ==========================================

    const porcentajesTacticos = {
        victoria: tactica.total
            ? tactica.resultados.victorias / tactica.total * 100
            : 0,

        empate: tactica.total
            ? tactica.resultados.empates / tactica.total * 100
            : 0,

        derrota: tactica.total
            ? tactica.resultados.derrotas / tactica.total * 100
            : 0
    };

    // ==========================================
    // 4. PORCENTAJES POR NIVEL DEL RIVAL
    // ==========================================

    const porcentajesNivel = {
        victoria: nivel.total
            ? nivel.resultados.victorias / nivel.total * 100
            : 0,

        empate: nivel.total
            ? nivel.resultados.empates / nivel.total * 100
            : 0,

        derrota: nivel.total
            ? nivel.resultados.derrotas / nivel.total * 100
            : 0
    };

    // ==========================================
    // 5. FUNCIÓN DE COMBINACIÓN
    // ==========================================

    const combinar = (general, tactica, nivel) => {

        return (
            general * pesoGeneral +
            tactica * pesoTactico +
            nivel * pesoNivel
        );
    };

    // ==========================================
    // 6. RESULTADO FINAL
    // ==========================================

    return {

        pesoGeneral: pesoGeneral * 100,
        pesoTactico: pesoTactico * 100,
        pesoNivel: pesoNivel * 100,

        resultados: {

            victoria: combinar(
                porcentajesGeneral.victoria,
                porcentajesTacticos.victoria,
                porcentajesNivel.victoria
            ),

            empate: combinar(
                porcentajesGeneral.empate,
                porcentajesTacticos.empate,
                porcentajesNivel.empate
            ),

            derrota: combinar(
                porcentajesGeneral.derrota,
                porcentajesTacticos.derrota,
                porcentajesNivel.derrota
            )
        },

        goles: {

            promedioFavor: combinar(
                general.goles.promedioFavor,
                tactica.goles.promedioFavor,
                nivel.goles.promedioFavor
            ),

            promedioContra: combinar(
                general.goles.promedioContra,
                tactica.goles.promedioContra,
                nivel.goles.promedioContra
            )
        },

        corners: {

            promedioFavor: combinar(
                general.corners.promedioFavor,
                tactica.corners.promedioFavor,
                nivel.corners.promedioFavor
            ),

            promedioContra: combinar(
                general.corners.promedioContra,
                tactica.corners.promedioContra,
                nivel.corners.promedioContra
            )
        }
    };
}



// ==========================================
// FUNCIÓN PRINCIPAL
// ==========================================

export function analizarEnfrentamiento(
    
    historialLocal,
    historialVisitante,
    estilosLocal,
    estilosVisitante,
    puntuacionEquipoLocal,
    puntuacionEquipoVisitante
) {
   
    // ==========================================
    // 1. FILTRAR HISTORIALES: RIVALES DE 2 A 5 ESTRELLAS
    // ==========================================

    const historialLocalFiltrado = historialLocal.filter(partido => {

        const puntuacion = Number(partido.puntuacionRival);

        return puntuacion >= 2 && puntuacion <= 5;
    });

    const historialVisitanteFiltrado = historialVisitante.filter(partido => {

        const puntuacion = Number(partido.puntuacionRival);

        return puntuacion >= 2 && puntuacion <= 5;
    });
    const historialLocalMismoNivel = historialLocalFiltrado.filter(
        partido =>
            Number(partido.puntuacionRival) === Number(puntuacionEquipoVisitante)
    );
    
    // El equipo visitante busca rivales del nivel del local.
    const historialVisitanteMismoNivel = historialVisitanteFiltrado.filter(
        partido =>
            Number(partido.puntuacionRival) === Number(puntuacionEquipoLocal)
    );
    


    // ==========================================
    // 2. HISTORIAL TÁCTICO DEL EQUIPO LOCAL
    //    SOLO POR ESTILO DEFENSIVO DEL RIVAL
    // ==========================================

    const partidosLocal = historialLocalFiltrado.filter(partido =>
        partido.estiloDefensivoRival === estilosVisitante.defensivo
    );

    const filtroLocal = "defensivo";


    // ==========================================
    // 3. HISTORIAL TÁCTICO DEL EQUIPO VISITANTE
    //    SOLO POR ESTILO DEFENSIVO DEL RIVAL
    // ==========================================

    const partidosVisitante = historialVisitanteFiltrado.filter(partido =>
        partido.estiloDefensivoRival === estilosLocal.defensivo
    );

    const filtroVisitante = "defensivo";


    // ==========================================
    // 4. ESTADÍSTICAS GENERALES Y TÁCTICAS
    // ==========================================

    const generalLocal = calcularEstadisticas(
        historialLocalFiltrado
    );

    const generalVisitante = calcularEstadisticas(
        historialVisitanteFiltrado
    );

    const tacticaLocal = calcularEstadisticas(
        partidosLocal
    );

    const tacticaVisitante = calcularEstadisticas(
        partidosVisitante
    );
    const nivelLocal = calcularEstadisticas(
        historialLocalMismoNivel
    );
    
    const nivelVisitante = calcularEstadisticas(
        historialVisitanteMismoNivel
    );


    // ==========================================
    // 5. COMPROBAR HISTORIAL DISPONIBLE
    // ==========================================

    if (
        !historialLocalFiltrado.length ||
        !historialVisitanteFiltrado.length
    ) {

        return {
            disponible: false,

            mensaje: "No hay historial suficiente contra rivales de 2 a 5 estrellas.",

            muestra: {
                local: historialLocalFiltrado.length,
                visitante: historialVisitanteFiltrado.length
            }
        };
    }


    // ==========================================
    // 6. COMBINAR AMBOS HISTORIALES
    // ==========================================

    const combinadoLocal = combinarEstadisticas(
        generalLocal,
        tacticaLocal,
        nivelLocal
    );

    const combinadoVisitante = combinarEstadisticas(
        generalVisitante,
        tacticaVisitante,
        nivelLocal
    );


    // ==========================================
    // 7. PROBABILIDADES DE VICTORIA, EMPATE Y DERROTA
    // ==========================================

    const puntuacionLocal = (
        combinadoLocal.resultados.victoria +
        combinadoVisitante.resultados.derrota
    ) / 2;

    const puntuacionEmpate = (
        combinadoLocal.resultados.empate +
        combinadoVisitante.resultados.empate
    ) / 2;

    const puntuacionVisitante = (
        combinadoVisitante.resultados.victoria +
        combinadoLocal.resultados.derrota
    ) / 2;

    const totalPuntuaciones =
        puntuacionLocal +
        puntuacionEmpate +
        puntuacionVisitante;

    const probabilidadesHistoricas = {

        victoriaLocal: totalPuntuaciones
            ? puntuacionLocal / totalPuntuaciones * 100
            : 0,

        empate: totalPuntuaciones
            ? puntuacionEmpate / totalPuntuaciones * 100
            : 0,

        victoriaVisitante: totalPuntuaciones
            ? puntuacionVisitante / totalPuntuaciones * 100
            : 0
    };


    // ==========================================
    // 8. GOLES ESPERADOS
    // ==========================================

    const golesEsperadosLocal = (
        combinadoLocal.goles.promedioFavor +
        combinadoVisitante.goles.promedioContra
    ) / 2;

    const golesEsperadosVisitante = (
        combinadoVisitante.goles.promedioFavor +
        combinadoLocal.goles.promedioContra
    ) / 2;
    // 8.1 GOLES ESPERADOS SEGÚN NIVEL DEL RIVAL
// ==========================================

    const golesNivelLocal = (
        nivelLocal.goles.promedioFavor +
        nivelVisitante.goles.promedioContra
    ) / 2;

    const golesNivelVisitante = (
        nivelVisitante.goles.promedioFavor +
        nivelLocal.goles.promedioContra
    ) / 2;

    const golesNivelTotal =
        golesNivelLocal + golesNivelVisitante;


    // ==========================================
    // 9. CÓRNERS ESPERADOS
    // ==========================================

    const cornersEsperadosLocal = (
        combinadoLocal.corners.promedioFavor +
        combinadoVisitante.corners.promedioContra
    ) / 2;

    const cornersEsperadosVisitante = (
        combinadoVisitante.corners.promedioFavor +
        combinadoLocal.corners.promedioContra
    ) / 2;

    const cornersNivelLocal = (
        nivelLocal.corners.promedioFavor +
        nivelVisitante.corners.promedioContra
    ) / 2;
    
    const cornersNivelVisitante = (
        nivelVisitante.corners.promedioFavor +
        nivelLocal.corners.promedioContra
    ) / 2;
    
    const cornersNivelTotal =
        cornersNivelLocal + cornersNivelVisitante;


    const golesTotalesEsperados =
        golesEsperadosLocal + golesEsperadosVisitante;

    const cornersTotalesEsperados =
        cornersEsperadosLocal + cornersEsperadosVisitante;


    // ==========================================
    // 10. MERCADOS DE GOLES MEDIANTE POISSON
    // ==========================================

    const probabilidades = calcularProbabilidadesResultado(
        golesEsperadosLocal,
        golesEsperadosVisitante
    );

    // Sustituimos únicamente el mercado 1X2
    // por el análisis histórico combinado.

    probabilidades.victoriaLocal =
        probabilidadesHistoricas.victoriaLocal;

    probabilidades.empate =
        probabilidadesHistoricas.empate;

    probabilidades.victoriaVisitante =
        probabilidadesHistoricas.victoriaVisitante;


    // ==========================================
    // 11. MERCADOS DE CÓRNERS
    // ==========================================

    const mercadosCorners = {
        masDe75: probabilidadMasDeCorners(cornersTotalesEsperados, 7.5),
        masDe85: probabilidadMasDeCorners(cornersTotalesEsperados, 8.5),
        masDe95: probabilidadMasDeCorners(cornersTotalesEsperados, 9.5),
        masDe105: probabilidadMasDeCorners(cornersTotalesEsperados, 10.5)
    };
    const mercadosCornersNivel = {
        masDe75: probabilidadMasDeCorners(cornersNivelTotal, 7.5),
        masDe85: probabilidadMasDeCorners(cornersNivelTotal, 8.5),
        masDe95: probabilidadMasDeCorners(cornersNivelTotal, 9.5),
        masDe105: probabilidadMasDeCorners(cornersNivelTotal, 10.5)
    };

    

    // ==========================================
    // 12. RESULTADO FINAL
    // ==========================================

    return {

        disponible: true,

        filtroPuntuacionRivales: {
            minimo: 2,
            maximo: 5
        },

        muestra: {
            generalLocal: historialLocalFiltrado.length,
            generalVisitante: historialVisitanteFiltrado.length,

            local: partidosLocal.length,
            visitante: partidosVisitante.length
        },

        filtros: {
            local: filtroLocal,
            visitante: filtroVisitante
        },

        estadisticasLocal: tacticaLocal,
        estadisticasVisitante: tacticaVisitante,

        estadisticasGenerales: {
            local: generalLocal,
            visitante: generalVisitante
        },

        analisisCombinado: {
            local: combinadoLocal,
            visitante: combinadoVisitante
        },

        goles: {
            local: golesEsperadosLocal,
            visitante: golesEsperadosVisitante,
            total: golesTotalesEsperados
        },

        corners: {
            local: cornersEsperadosLocal,
            visitante: cornersEsperadosVisitante,
            total: cornersTotalesEsperados
        },

        cornersPorPuntuacion: {
            local: cornersNivelLocal,
            visitante: cornersNivelVisitante,
            total: cornersNivelTotal,
        
            puntuacionRivalLocal: puntuacionEquipoVisitante,
            puntuacionRivalVisitante: puntuacionEquipoLocal,
        
            muestra: {
                local: nivelLocal.total,
                visitante: nivelVisitante.total
            },
        
            estadisticas: {
                local: nivelLocal.corners,
                visitante: nivelVisitante.corners
            }
        },

        golesPorPuntuacion: {
        local: golesNivelLocal,
        visitante: golesNivelVisitante,
        total: golesNivelTotal,

        puntuacionRivalLocal: puntuacionEquipoVisitante,
        puntuacionRivalVisitante: puntuacionEquipoLocal,

        muestra: {
            local: nivelLocal.total,
            visitante: nivelVisitante.total
        },

        estadisticas: {
            local: nivelLocal.goles,
            visitante: nivelVisitante.goles
        }
    },

        probabilidades,

        mercados: {
            masDe15Goles: probabilidades.masDe15Goles,
            masDe25Goles: probabilidades.masDe25Goles,
            masDe35Goles: probabilidades.masDe35Goles,
            ambosMarcan: probabilidades.ambosMarcan,
            ambosNoMarcan: probabilidades.ambosNoMarcan,
            corners: mercadosCorners,
            cornersPorPuntuacion: mercadosCornersNivel
        }
    };
}


// ==========================================
// ANÁLISIS INDIVIDUAL CONTRA ESTILO DEFENSIVO
// ==========================================

function probabilidadPoisson(lambda, minimo) {

    lambda = Number(lambda ?? 0);

    if (lambda <= 0) return 0;

    let acumulado = 0;
    let factorial = 1;

    for (let i = 0; i < minimo; i++) {

        if (i > 0) factorial *= i;

        acumulado += (
            Math.pow(lambda, i) *
            Math.exp(-lambda)
        ) / factorial;
    }

    return Number((1 - acumulado).toFixed(4));
}


export function analizarJugadorContraEstiloDefensivo(
    jugadorId,
    estadisticasJugadores,
    estiloDefensivoRival
) {
    const idJugador = String(jugadorId);

    // 1. Filtrar los registros del jugador
    const estadisticasJugador = estadisticasJugadores.filter(registro => {
        const id = registro.player?._id ?? registro.player;
        return String(id) === idJugador;
    });

    if (estadisticasJugador.length === 0) {
        return {
            disponible: false,
            mensaje: "No existen estadísticas para este jugador"
        };
    }

    // 2. Identificar el equipo del jugador
    const jugador = estadisticasJugador[0].player;
    const equipoId = jugador?.equipo?._id ?? jugador?.equipo;

    if (!equipoId) {
        return {
            disponible: false,
            mensaje: "No se pudo identificar el equipo del jugador"
        };
    }

    // 3. Filtrar partidos contra el estilo defensivo indicado
    const partidosFiltrados = estadisticasJugador.filter(registro => {
        const partido = registro.match;

        if (!partido || typeof partido !== "object") return false;

        const idLocal = partido.team1?._id ?? partido.team1;
        const idVisitante = partido.team2?._id ?? partido.team2;

        const equipoJugador = String(equipoId);

        // El jugador pertenecía al equipo local
        if (String(idLocal) === equipoJugador) {
            return partido.estilodefteam2 === estiloDefensivoRival;
        }

        // El jugador pertenecía al equipo visitante
        if (String(idVisitante) === equipoJugador) {
            return partido.estilodefteam1 === estiloDefensivoRival;
        }

        return false;
    });

    // 4. Comprobar historial
    if (partidosFiltrados.length === 0) {
        return {
            disponible: false,
            mensaje: "El jugador no tiene partidos registrados contra este estilo defensivo",
            estiloDefensivoAnalizado: estiloDefensivoRival,
            partidosAnalizados: 0
        };
    }

    // 5. Calcular totales
    const total = partidosFiltrados.reduce((acumulado, registro) => {
        acumulado.goles += Number(registro.goles ?? 0);
        acumulado.asistencias += Number(registro.asistencias ?? 0);
        acumulado.tirospuerta += Number(registro.tirospuerta ?? 0);
        acumulado.faltascometidaspartido += Number(registro.faltascometidaspartido ?? 0);
        acumulado.faltasrecibidaspartido += Number(registro.faltasrecibidaspartido ?? 0);

        return acumulado;
    }, {
        goles: 0,
        asistencias: 0,
        tirospuerta: 0,
        faltascometidaspartido: 0,
        faltasrecibidaspartido: 0
    });

    // 6. Calcular número de partidos
    const partidosAnalizados = partidosFiltrados.length;

    // 7. Calcular promedios
    const promedio = {};

    Object.keys(total).forEach(campo => {
        promedio[campo] = Number(
            (total[campo] / partidosAnalizados).toFixed(2)
        );
    });

    // 8. Calcular probabilidades Poisson
    const probabilidades = {};

    Object.keys(promedio).forEach(campo => {
        probabilidades[campo] = {
            alMenos1: probabilidadPoisson(promedio[campo], 1),
            alMenos2: probabilidadPoisson(promedio[campo], 2),
            alMenos3: probabilidadPoisson(promedio[campo], 3)
        };
    });

    // 9. Devolver análisis
    return {
        disponible: true,
        jugadorId: idJugador,
        equipoId: String(equipoId),
        estiloDefensivoAnalizado: estiloDefensivoRival,
        partidosAnalizados,
        totales: total,
        prediccion: promedio,
        probabilidades
    };
}

export function analizarJugadorContraPuntuacionRival(
    jugadorId,
    estadisticasJugadores,
    puntuacionRival
) {

    
    const idJugador = String(jugadorId);

    // 1. Filtrar los registros del jugador
    const estadisticasJugador = estadisticasJugadores.filter(registro => {
        const id = registro.player?._id ?? registro.player;
        return String(id) === idJugador;
    });
    

    estadisticasJugador.forEach(registro => {
        const partido = registro.match;
    
    });
    if (estadisticasJugador.length === 0) {
        return {
            disponible: false,
            mensaje: "No existen estadísticas para este jugador"
        };
    }

    // 2. Identificar el equipo del jugador
    const jugador = estadisticasJugador[0].player;
    const equipoId = jugador?.equipo?._id ?? jugador?.equipo;

    if (!equipoId) {
        return {
            disponible: false,
            mensaje: "No se pudo identificar el equipo del jugador"
        };
    }

    // 3. Filtrar partidos según la puntuación del rival
    const partidosFiltrados = estadisticasJugador.filter(registro => {
        const partido = registro.match;

        if (!partido || typeof partido !== "object") return false;

        const idLocal = partido.team1?._id ?? partido.team1;
        const idVisitante = partido.team2?._id ?? partido.team2;

        const equipoJugador = String(equipoId);

        // El jugador pertenecía al equipo local
        if (String(idLocal) === equipoJugador) {
            return Number(partido.team2?.puntuacion) === Number(puntuacionRival);
        }

        // El jugador pertenecía al equipo visitante
        if (String(idVisitante) === equipoJugador) {
            return Number(partido.team1?.puntuacion) === Number(puntuacionRival);
        }

        return false;
    });

    // 4. Comprobar historial
    if (partidosFiltrados.length === 0) {
        return {
            disponible: false,
            mensaje: "El jugador no tiene partidos registrados contra rivales de esta puntuación",
            puntuacionRivalAnalizada: puntuacionRival,
            partidosAnalizados: 0
        };
    }

    // 5. Calcular totales
    const total = partidosFiltrados.reduce((acumulado, registro) => {
        acumulado.goles += Number(registro.goles ?? 0);
        acumulado.asistencias += Number(registro.asistencias ?? 0);
        acumulado.tirospuerta += Number(registro.tirospuerta ?? 0);
        acumulado.faltascometidaspartido += Number(registro.faltascometidaspartido ?? 0);
        acumulado.faltasrecibidaspartido += Number(registro.faltasrecibidaspartido ?? 0);

        return acumulado;
    }, {
        goles: 0,
        asistencias: 0,
        tirospuerta: 0,
        faltascometidaspartido: 0,
        faltasrecibidaspartido: 0
    });

    // 6. Calcular número de partidos
    const partidosAnalizados = partidosFiltrados.length;

    // 7. Calcular promedios
    const promedio = {};

    Object.keys(total).forEach(campo => {
        promedio[campo] = Number(
            (total[campo] / partidosAnalizados).toFixed(2)
        );
    });

    // 8. Calcular probabilidades Poisson
    const probabilidades = {};

    Object.keys(promedio).forEach(campo => {
        probabilidades[campo] = {
            alMenos1: probabilidadPoisson(promedio[campo], 1),
            alMenos2: probabilidadPoisson(promedio[campo], 2),
            alMenos3: probabilidadPoisson(promedio[campo], 3)
        };
    });

    // 9. Devolver análisis
    return {
        disponible: true,
        jugadorId: idJugador,
        equipoId: String(equipoId),
        puntuacionRivalAnalizada: Number(puntuacionRival),
        partidosAnalizados,
        totales: total,
        prediccion: promedio,
        probabilidades
    };
}
