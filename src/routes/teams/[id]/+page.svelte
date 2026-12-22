
<script>
// @ts-nocheck
    import playerTeam from "../../../conexiones/playerAxios.js";
    import playerstatsAxios from "../../../conexiones/playerStatsAxios.js";
    import matchTeam from "../../../conexiones/matchAxios.js";
    import NavBar from "../../../components/navBar.svelte"
    let { data } = $props();
    import { goto } from "$app/navigation";
    import { onMount } from "svelte";

    let partidos = $derived(data.partidos ?? []);
    let jugadores = $derived(data.jugadores ?? []);
    let estadisticas = $derived(data.estadisticas ?? []);
    let mostrarModal = $state(false);
    let tipoModal = $state("");
    let estrellaSeleccionada = $state("5");
    let tokenUser = $state(false);

    
    onMount(() => {
        const token = localStorage.getItem("token");

        if (!token) {
            tokenUser = false;
            return;
        }

        try {
            const payload = JSON.parse(
                atob(token.split(".")[1]
                    .replace(/-/g, "+")
                    .replace(/_/g, "/"))
            );

            // Comprobar caducidad y estado de la cuenta
            tokenUser = !!payload.exp &&
                        payload.exp * 1000 > Date.now() &&
                        payload.estado === "activo";

        } catch (error) {
            tokenUser = false;
        }
    });

    // FILTROS GENERALES
    let filtroCompeticion = $state("Todos");
    let filtroRival = $state("Todos");
    let filtroRival1 = $state("Todos");
    const competiciones = [
        "Todos",
        "Liga",
        "Copa",
        "Champions",
        "Euro"
    ];

    // FILTROS DEL RIVAL
    let filtroPuntuacionRival = $state("Todos");
    let filtroDefensivoRival = $state("Todos");
    let filtroOfensivoRival = $state("Todos");
    let filtroEstiloDefensivo = $state("Todos");

    const estilosOfensivos = [
        "juego_interior",
        "juego_directo",
        "juego_exterior",
        "contraataque"
    ];

    const estilosDefensivos = [
        "presion_alta",
        "bloque_medio",
        "bloque_bajo"
    ];

    let mostrarTodos = $state(false);

    

    // BUSCAR EL CLUB EN EL HISTORIAL
    let club = $derived(
        partidos
            .flatMap(partido => [
                partido.team1,
                partido.team2
            ])
            .find(equipo =>
                equipo?._id?.toString() === data.equipoId?.toString()
            )
    );

    // NORMALIZAR TODOS LOS ENCUENTROS
    let partidosAnalizados = $derived(
        partidos.map(partido => {

            const equipoId = String(data.equipoId);

            const idTeam1 = partido.team1?._id?.toString();
            const idTeam2 = partido.team2?._id?.toString();

            const esTeam1 = idTeam1 === equipoId;
            const esTeam2 = idTeam2 === equipoId;

            // Comprobar que el equipo participa
            if (!esTeam1 && !esTeam2) return null;

            // Equipo analizado
            const equipo = esTeam1
                ? partido.team1
                : partido.team2;

            // Rival
            const rival = esTeam1
                ? partido.team2
                : partido.team1;

                

            // Goles del equipo analizado
            const golesFavor = Number(
                esTeam1
                    ? partido.golesteam1
                    : partido.golesteam2
            ) || 0;

            // Goles recibidos
            const golesContra = Number(
                esTeam1
                    ? partido.golesteam2
                    : partido.golesteam1
            ) || 0;

            // Córners del equipo analizado
            const cornersFavor = Number(
                esTeam1
                    ? partido.cornersteam1
                    : partido.cornersteam2
            ) || 0;

            // Córners del rival
            const cornersContra = Number(
                esTeam1
                    ? partido.cornersteam2
                    : partido.cornersteam1
            ) || 0;

            // Determinar resultado
            let resultado = "empate";

            if (golesFavor > golesContra) {
                resultado = "victoria";
            } else if (golesFavor < golesContra) {
                resultado = "derrota";
            }

            return {
                id: partido._id,

                equipo: {
                    nombre: equipo?.nombre,
                    puntuacion: equipo?.puntuacion
                },

                rival: {
                    id: rival?._id,
                    nombre: rival?.nombre,
                    puntuacion: Number(rival?.puntuacion) || 0,

                    estiloOfensivo: esTeam1
                        ? partido.estiloofteam2
                        : partido.estiloofteam1,

                    estiloDefensivo: esTeam1
                        ? partido.estilodefteam2
                        : partido.estilodefteam1
                },

                golesFavor,
                golesContra,
                cornersFavor,
                cornersContra,

                resultado,

                competicion: partido.competicion,
                temporada: partido.temporada,

                estiloOfensivo: esTeam1
                    ? partido.estiloofteam1
                    : partido.estiloofteam2,

                estiloDefensivo: esTeam1
                    ? partido.estilodefteam1
                    : partido.estilodefteam2,

                local: esTeam1
            };
        }).filter(Boolean)
    );

    

    // FILTRAR POR COMPETICIÓN
    // FILTRAR POR COMPETICIÓN Y PUNTUACIÓN DEL RIVAL
    // FILTRAR POR COMPETICIÓN Y PUNTUACIÓN DEL RIVAL
let partidosFiltrados = $derived(
    partidos.filter(partido => {

        // Buscar el partido correspondiente en los datos analizados
        const partidoAnalizado = partidosAnalizados.find(
            item => String(item.id) === String(partido._id)
        );

        if (!partidoAnalizado) return false;

        const coincideCompeticion =
            filtroCompeticion === "Todos" ||
            partido.competicion === filtroCompeticion;

        const coincidePuntuacion =
            filtroRival1 === "Todos" ||
            partidoAnalizado.rival.puntuacion === Number(filtroRival1);

        const coincideEstiloDefensivo =
        filtroEstiloDefensivo === "Todos" ||
        partidoAnalizado.rival.estiloDefensivo === filtroEstiloDefensivo;

        return coincideCompeticion &&
            coincidePuntuacion &&
            coincideEstiloDefensivo;
    })
);

// MOSTRAR TRES O TODOS
let partidosVisibles = $derived(
    mostrarTodos
        ? [...partidosFiltrados].reverse()
        : [...partidosFiltrados].reverse().slice(0, 3)
);


    // FILTRAR ENCUENTROS SEGÚN EL PERFIL DEL RIVAL
    let partidosPorRival = $derived(
        partidosAnalizados.filter(partido => {

            const coincideCompeticion =
                filtroCompeticion === "Todos" ||
                partido.competicion === filtroCompeticion;

            const coincidePuntuacion =
                filtroPuntuacionRival === "Todos" ||
                partido.rival.puntuacion === Number(filtroPuntuacionRival);

            const coincideDefensivo =
                filtroDefensivoRival === "Todos" ||
                partido.rival.estiloDefensivo === filtroDefensivoRival;

            const coincideOfensivo =
                filtroOfensivoRival === "Todos" ||
                partido.rival.estiloOfensivo === filtroOfensivoRival;

            return (
                coincideCompeticion &&
                coincidePuntuacion &&
                coincideDefensivo &&
                coincideOfensivo
            );
        })
    );
    let modalEstadisticas = $state(false);
    let partidoSeleccionado = $state(null);

    let jugadoresTeam1 = $state([]);
    let jugadoresTeam2 = $state([]);

    let registrosEstadisticas = $state([]);

    let cargandoJugadores = $state(false);
    let guardandoEstadisticas = $state(false);

    let errorEstadisticas = $state("");
    let mensajeEstadisticas = $state("");

    // IDs registrados durante la sesión actual
    let partidosRegistradosLocal = $state(new Set());

    // CALCULAR VICTORIAS, EMPATES Y DERROTAS
    function calcularRendimiento(lista) {

        const total = lista.length;

        const victorias = lista.filter(
            p => p.resultado === "victoria"
        ).length;

        const empates = lista.filter(
            p => p.resultado === "empate"
        ).length;

        const derrotas = lista.filter(
            p => p.resultado === "derrota"
        ).length;

        return {
            total,
            victorias,
            empates,
            derrotas,

            porcentajeVictorias: total
                ? (victorias / total) * 100
                : 0,

            porcentajeEmpates: total
                ? (empates / total) * 100
                : 0,

            porcentajeDerrotas: total
                ? (derrotas / total) * 100
                : 0
        };
    }

    // CALCULAR PROMEDIOS ESTADÍSTICOS
    function calcularPromedios(lista) {

        const total = lista.length;

        if (!total) {
            return {
                golesFavor: 0,
                golesContra: 0,
                cornersFavor: 0,
                cornersContra: 0
            };
        }

        const suma = (campo) =>
            lista.reduce((acumulado, partido) => {
                return acumulado + partido[campo];
            }, 0);

        return {
            golesFavor: suma("golesFavor") / total,
            golesContra: suma("golesContra") / total,
            cornersFavor: suma("cornersFavor") / total,
            cornersContra: suma("cornersContra") / total
        };
    }

    // ESTADÍSTICAS DINÁMICAS
    let rendimientoRival = $derived(
        calcularRendimiento(partidosPorRival)
    );

    let promediosRival = $derived(
        calcularPromedios(partidosPorRival)
    );

    // CAMBIAR FILTRO DE COMPETICIÓN
    function cambiarFiltro(competicion) {
        filtroCompeticion = competicion;
        mostrarTodos = false;
    }

    // REINICIAR FILTROS DEL ANÁLISIS
    function reiniciarFiltrosRival() {
        filtroPuntuacionRival = "Todos";
        filtroDefensivoRival = "Todos";
        filtroOfensivoRival = "Todos";
    }

    // FORMATEAR ESTILOS
    function formatoEstilo(valor) {
        if (!valor) return "—";

        return valor
            .replaceAll("_", " ")
            .replace(/\b\w/g, letra => letra.toUpperCase());
    }

    // CALCULAR PORCENTAJES DEL CLUB
    function porcentaje(valor) {
        if (!club || !club.totalencuentros) return 0;

        return (valor / club.totalencuentros) * 100;
    }
    $effect(() => {
    
});
    // modal

    let modalAnalisis = $state(false);

    // Abrir modal
    function abrirAnalisis() {
        modalAnalisis = true;
    }

    // Cerrar modal
    function cerrarAnalisis() {
        modalAnalisis = false;
    }

    async function abrirModalEstadisticas(partido) {

    const matchId = String(partido._id);

    // Evitar registrar un encuentro ya completado
    if (
        partido.estadisticasRegistradas === true ||
        partidosRegistradosLocal.has(matchId)
    ) {
        return;
    }

    partidoSeleccionado = partido;

    modalEstadisticas = true;
    cargandoJugadores = true;

    errorEstadisticas = "";
    mensajeEstadisticas = "";

    registrosEstadisticas = [];

    try {

        // Obtener jugadores de ambos equipos
        const [responseTeam1, responseTeam2] = await Promise.all([
            playerTeam.get(`/${partido.team1._id}`),
            playerTeam.get(`/${partido.team2._id}`)
        ]);

        jugadoresTeam1 = responseTeam1.data.players ?? [];
        jugadoresTeam2 = responseTeam2.data.players ?? [];

        // Preparar formulario del equipo 1
        const registrosTeam1 = jugadoresTeam1.map(jugador => ({
            player: jugador._id,
            nombre: jugador.nombre,
            apellidos: jugador.apellidos,
            posicion: jugador.posicion,
            equipoNombre: partido.team1.nombre,
            equipoId: partido.team1._id,
            seleccionado: false,
            minutosjugados: 0,
            titular: false,
            goles: 0,
            asistencias: 0,
            tirostotales: 0,
            tirospuerta: 0,
            faltascometidaspartido: 0,
            faltasrecibidaspartido: 0,
            valoracion: 0
        }));

        // Preparar formulario del equipo 2
        const registrosTeam2 = jugadoresTeam2.map(jugador => ({
            player: jugador._id,
            nombre: jugador.nombre,
            apellidos: jugador.apellidos,
            posicion: jugador.posicion,
            equipoNombre: partido.team2.nombre,
            equipoId: partido.team2._id,
            seleccionado: false,
            minutosjugados: 0,
            titular: false,
            goles: 0,
            asistencias: 0,
            tirostotales: 0,
            tirospuerta: 0,
            faltascometidaspartido: 0,
            faltasrecibidaspartido: 0,
            valoracion: 0
        }));

        registrosEstadisticas = [
            ...registrosTeam1,
            ...registrosTeam2
        ];

    } catch (error) {

        console.error("ERROR AL CARGAR JUGADORES:", error);

        errorEstadisticas =
            "No se pudieron cargar los jugadores de ambos equipos.";

    } finally {

        cargandoJugadores = false;
    }
    }


    // CERRAR MODAL
    function cerrarModalEstadisticas() {

    if (guardandoEstadisticas) return;

    modalEstadisticas = false;
    partidoSeleccionado = null;

    registrosEstadisticas = [];
    errorEstadisticas = "";
    }


    // REGISTRAR ESTADÍSTICAS DE AMBOS EQUIPOS
    
async function guardarEstadisticas() {

if (!partidoSeleccionado || guardandoEstadisticas) return;

errorEstadisticas = "";
mensajeEstadisticas = "";

const jugadoresSeleccionados = registrosEstadisticas.filter(
    registro => registro.seleccionado
);

if (jugadoresSeleccionados.length === 0) {

    errorEstadisticas =
        "Selecciona al menos un jugador para registrar sus estadísticas.";

    return;
}

guardandoEstadisticas = true;

try {

    const datos = {
        match: partidoSeleccionado._id,

        estadisticas: jugadoresSeleccionados.map(jugador => ({
            player: jugador.player,

            minutosjugados: Number(jugador.minutosjugados),
            titular: Boolean(jugador.titular),

            goles: Number(jugador.goles),
            asistencias: Number(jugador.asistencias),

            tirostotales: Number(jugador.tirostotales),
            tirospuerta: Number(jugador.tirospuerta),

            faltascometidaspartido: Number(
                jugador.faltascometidaspartido
            ),

            faltasrecibidaspartido: Number(
                jugador.faltasrecibidaspartido
            ),

            valoracion: Number(jugador.valoracion)
        }))
    };

    await playerstatsAxios.post("/", datos);

    // Actualizar estado local del encuentro
    const matchId = String(partidoSeleccionado._id);

    partidosRegistradosLocal = new Set([
        ...partidosRegistradosLocal,
        matchId
    ]);

    partidoSeleccionado.estadisticasRegistradas = true;

    mensajeEstadisticas =
        "Estadísticas registradas correctamente.";

    modalEstadisticas = false;

    partidoSeleccionado = null;

    registrosEstadisticas = [];

} catch (error) {

    console.error("ERROR AL GUARDAR ESTADÍSTICAS:", error);

    errorEstadisticas =
        error.response?.data?.message ||
        "No se pudieron registrar las estadísticas.";

} finally {

    guardandoEstadisticas = false;
}
}


    // Calcula la media por encuentro
function calcularMedia(valor, encuentros) {
    if (!encuentros) return 0;

    return (Number(valor || 0) / encuentros);
}

// Clasifica al jugador según su media
function obtenerPerfilJugador(jugador) {

    const encuentros = Number(jugador.encuentros || 0);

    const goles = calcularMedia(jugador.goles, encuentros);
    const asistencias = calcularMedia(jugador.asistencias, encuentros);
    const tiros = calcularMedia(jugador.tirospuerta, encuentros);
    const recibidas = calcularMedia(jugador.faltasrecibidas, encuentros);
    const cometidas = calcularMedia(jugador.faltascometidas, encuentros);

    return {
        goles: {
            media: goles,
            categoria: goles >= 1 ? "Matador"
                : goles >= 0.5 ? "Ocasional"
                : "Poco goleador"
        },

        asistencias: {
            media: asistencias,
            categoria: asistencias >= 1 ? "Asistente élite"
                : asistencias >= 0.5 ? "Poco creador"
                : "Poco asistente"
        },
        tirospuerta: {
            media: tiros,
            categoria: tiros >= 3 ? "Muy rematador"
                : tiros >= 2 ? "Rematador frecuente"
                : tiros >= 1 ? "Ocasional"
                : "Irregular"
        },

        faltasrecibidas: {
            media: recibidas,
            categoria: recibidas >= 2 ? "Muy desequilibrante"
                : recibidas >= 1.5 ? "Provocador"
                : recibidas >= 0.5 ? "Timido"
                : "Poco incisivo"
        },

        faltascometidas: {
            media: cometidas,
            categoria: cometidas >= 2.5 ? "Agresivo"
                : cometidas >= 1.8 ? "Intenso"
                : cometidas >= 1 ? "Competitivo"
                : "Disciplinado"
        }
    };
}




function obtenerRendimientoPorEstrellas(jugador) {

    const partidosJugador = estadisticas.flatMap(registro => {

        const partidoAnalizado = partidosAnalizados.find(
            item => String(item.id) === String(registro.matchId)
        );

        if (!partidoAnalizado) return [];

        const estadisticaJugador = (registro.estadisticas || []).find(
            stat => String(stat.player?._id ?? stat.player) === String(jugador._id)
        );

        if (!estadisticaJugador) return [];

        const puntuacion = Number(partidoAnalizado.rival?.puntuacion);

        if (![1, 2, 3, 4, 5].includes(puntuacion)) return [];

        return [{
            puntuacion,
            local: partidoAnalizado.local,
            ...estadisticaJugador
        }];
    });


    // CALCULAR MEDIAS
    function calcularMedias(registros) {

        const encuentros = registros.length;

        const media = campo => {

            if (encuentros === 0) return null;

            const total = registros.reduce(
                (suma, registro) =>
                    suma + (Number(registro[campo]) || 0),
                0
            );

            return Number((total / encuentros).toFixed(2));
        };

        return {
            encuentros,
            goles: media("goles"),
            asistencias: media("asistencias"),
            tirospuerta: media("tirospuerta"),
            faltasrecibidas: media("faltasrecibidaspartido"),
            faltascometidas: media("faltascometidaspartido")
        };
    }


    // CALCULAR CONSTANCIA
    function calcularConstancia(registros) {

        const encuentros = registros.length;

        const calcular = campo => {

            if (encuentros === 0) {
                return {
                    participaciones: 0,
                    porcentaje: 0,
                    categoria: "Sin datos"
                };
            }

            const participaciones = registros.filter(
                registro => Number(registro[campo]) >= 1
            ).length;

            const porcentaje = Number(
                ((participaciones / encuentros) * 100).toFixed(1)
            );

            let categoria = "Muy irregular";

            if (porcentaje >= 75) {
                categoria = "Muy regular";
            } else if (porcentaje >= 50) {
                categoria = "Irregular";
            }

            return {
                participaciones,
                porcentaje,
                categoria
            };
        };

        return {
            encuentros,
            goles: calcular("goles"),
            asistencias: calcular("asistencias"),
            tirospuerta: calcular("tirospuerta"),
            faltasrecibidas: calcular("faltasrecibidaspartido"),
            faltascometidas: calcular("faltascometidaspartido")
        };
    }


    // SEPARAR POR ESTRELLAS
    const resultado = {};

    for (const estrellas of [1, 2, 3, 4, 5]) {

        const partidosEstrellas = partidosJugador.filter(
            partido => partido.puntuacion === estrellas
        );

       resultado[estrellas] = {
    general: calcularMedias(partidosEstrellas),

    local: calcularMedias(
        partidosEstrellas.filter(partido => partido.local)
    ),

    visitante: calcularMedias(
        partidosEstrellas.filter(partido => !partido.local)
    ),

    constancia: {
        general: calcularConstancia(partidosEstrellas),

        local: calcularConstancia(
            partidosEstrellas.filter(partido => partido.local)
        ),

        visitante: calcularConstancia(
            partidosEstrellas.filter(partido => !partido.local)
        )
    }
};
    }

    return resultado;
}




function abrirAnalisis1() {

const token = localStorage.getItem("token");


// No hay sesión
if (!token ) {
    tipoModal = "login";
    mostrarModal = true;
    return;
}

try {

    const payload = JSON.parse(
        atob(token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/"))
    );

    // Comprobar caducidad del token
    if (!payload.exp || payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        tipoModal = "login";
        mostrarModal = true;
        return;
    }

    // Comprobar estado de la cuenta
    if (payload.estado!== "activo") {
        tipoModal = "inactivo";
        mostrarModal = true;
        return;
    }

    // Acceso permitido
    abrirAnalisis();

} catch (error) {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    tipoModal = "login";
    mostrarModal = true;
}
}

    function cerrarModal() {
    mostrarModal = false;
    }

    function irLogin() {
    mostrarModal = false;
    goto("/auth");
    }

// Editar estilos de los equipos

let partidoEditando = $state(null);

let estilosEditados = $state({
    estiloofteam1: "",
    estiloofteam2: "",
    estilodefteam1: "",
    estilodefteam2: ""
});

let guardandoEstilos = $state(false);
let errorEstilos = $state("");
let mensajeEstilos = $state("");


// ==========================================
// INICIAR EDICIÓN
// ==========================================

function editarEstilos(partido) {

    partidoEditando = partido._id;

    estilosEditados = {
        estiloofteam1: partido.estiloofteam1,
        estiloofteam2: partido.estiloofteam2,
        estilodefteam1: partido.estilodefteam1,
        estilodefteam2: partido.estilodefteam2
    };

    errorEstilos = "";
    mensajeEstilos = "";
}


// ==========================================
// CANCELAR EDICIÓN
// ==========================================

function cancelarEdicion() {
    partidoEditando = null;
    errorEstilos = "";
}


// ==========================================
// GUARDAR ESTILOS
// ==========================================

async function guardarEstilos() {
    if (!partidoEditando || guardandoEstilos) return;

    try {
        guardandoEstilos = true;
        errorEstilos = "";

        const token = localStorage.getItem("token");

        if (!token) {
            errorEstilos = "No tienes una sesión activa. Inicia sesión nuevamente.";
            return;
        }

        const response = await matchTeam.put(
            `/styles/${partidoEditando}`,
            estilosEditados,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const partidoActualizado = response.data.match;

        const partido = data.partidos.find(
            p => p._id === partidoEditando
        );

        if (partido) {
            Object.assign(partido, {
                estiloofteam1: partidoActualizado.estiloofteam1,
                estiloofteam2: partidoActualizado.estiloofteam2,
                estilodefteam1: partidoActualizado.estilodefteam1,
                estilodefteam2: partidoActualizado.estilodefteam2
            });
        }

        partidoEditando = null;

    } catch (error) {
        console.error("ERROR AL ACTUALIZAR ESTILOS:", error);

        errorEstilos =
            error.response?.data?.message ||
            error.response?.data?.error ||
            "No se pudieron actualizar los estilos tácticos";

    } finally {
        guardandoEstilos = false;
    }
}
</script>

<NavBar />
<section class="min-h-screen bg-[#0b1117] text-white p-6">
    
    <div class="max-w-10xl mx-auto">

        <!-- CABECERA -->

        <div class="mb-8">

            <span class="text-[#00ff66] text-xs font-bold tracking-[3px]">
                PREDICTPRO / ESTADÍSTICAS
            </span>

            <h1 class="text-3xl font-black mt-2">
                Perfil del Club
            </h1>

            <p class="text-gray-500 text-sm mt-2">
                Comparativa estadística de todos los partidos registrados.
            </p>

        </div>


        <!-- PERFIL DEL CLUB -->

        {#if club}

            <section class="mb-10">

                <div class="bg-[#111a22] border border-white/10 rounded-2xl p-6">

                    <!-- INFORMACIÓN PRINCIPAL -->

                    <div class="flex flex-col md:flex-row items-center gap-6">

                        <!-- ESCUDO -->

                        <div class="w-28 h-28 flex items-center justify-center bg-[#0b1117] rounded-2xl border border-white/10 shrink-0">

                            <img
                                src={club.escudo}
                                alt={club.nombre}
                                class="w-20 h-20 object-contain"
                            />

                        </div>

                        <!-- NOMBRE Y PAÍS -->

                        <div class="flex-1 text-center md:text-left">

                            <span class="text-xs text-[#00ff66] font-bold tracking-widest">
                                PERFIL DEL CLUB
                            </span>

                            <h2 class="text-3xl font-black mt-2">
                                {club.nombre}
                            </h2>

                            <p class="text-sm text-gray-500 mt-1">
                                {club.pais}
                            </p>

                            <!-- PUNTUACIÓN -->

                            <div class="flex justify-center md:justify-start gap-1 mt-3">

                                {#each Array(5) as _, i}

                                    <span
                                        class="text-xl"
                                        class:text-[#00ff66]={i < club.puntuacion}
                                        class:text-gray-700={i >= club.puntuacion}
                                    >
                                        ★
                                    </span>

                                {/each}

                            </div>

                        </div>

                        <!-- TOTAL ENCUENTROS -->

                        <div class="text-center bg-[#0b1117] border border-white/10 rounded-xl p-5 min-w-32">

                            <span class="block text-3xl font-black text-[#00ff66]">
                                {club.totalencuentros}
                            </span>

                            <span class="text-[10px] text-gray-500 font-bold tracking-widest">
                                ENCUENTROS
                            </span>

                        </div>

                    </div>


                    <!-- ESTADÍSTICAS GENERALES -->

                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">

                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5">

                            <span class="text-xs text-gray-500">
                                Goles a favor
                            </span>

                            <p class="text-2xl font-black mt-1">
                                {club.golesafavor}
                            </p>

                        </div>

                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5">

                            <span class="text-xs text-gray-500">
                                Goles en contra
                            </span>

                            <p class="text-2xl font-black mt-1">
                                {club.golesencontra}
                            </p>

                        </div>

                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5">

                            <span class="text-xs text-gray-500">
                                Victorias
                            </span>

                            <p class="text-2xl font-black text-[#00ff66] mt-1">
                                {club.encuentrosganados}
                            </p>

                        </div>

                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5">

                            <span class="text-xs text-gray-500">
                                Córners creados
                            </span>

                            <p class="text-2xl font-black mt-1">
                                {club.cornerscreados}
                            </p>

                        </div>

                    </div>


                    <!-- BARRA DE RENDIMIENTO -->

                    <div class="mt-7">

                        <div class="flex justify-between text-xs mb-3">

                            <span class="text-gray-500 font-bold tracking-wider">
                                RENDIMIENTO
                            </span>

                            <span class="text-[#00ff66] font-bold">
                                {porcentaje(club.encuentrosganados).toFixed(1)}% victorias
                            </span>

                        </div>

                        <div class="flex h-3 overflow-hidden rounded-full bg-gray-800">

                            {#if club.totalencuentros > 0}

                                <div
                                    class="bg-[#00ff66]"
                                    style={`width: ${porcentaje(club.encuentrosganados)}%`}
                                ></div>

                                <div
                                    class="bg-yellow-400"
                                    style={`width: ${porcentaje(club.encuentrosempatados)}%`}
                                ></div>

                                <div
                                    class="bg-red-500"
                                    style={`width: ${porcentaje(club.encuentrosperdidos)}%`}
                                ></div>

                            {/if}

                        </div>

                        <div class="flex flex-wrap gap-4 mt-3 text-[10px] font-bold">

                            <span class="text-[#00ff66]">
                                ● {club.encuentrosganados} VICTORIAS
                            </span>

                            <span class="text-yellow-400">
                                ● {club.encuentrosempatados} EMPATES
                            </span>

                            <span class="text-red-500">
                                ● {club.encuentrosperdidos} DERROTAS
                            </span>

                        </div>

                    </div>
                    <div class="mt-8 flex justify-center">
                        <button
                            onclick={abrirAnalisis1}
                            class="flex items-center gap-3 px-7 py-4 rounded-xl bg-[#00ff66] text-[#0b1117] font-black text-sm hover:bg-[#00e65c] transition duration-300 shadow-lg shadow-[#00ff66]/10"
                        >
                            <span>ANÁLISIS ESTADÍSTICO PRO</span>
                            <span>↗</span>
                        </button>
                    </div>
                </div>

            </section>

        {/if}
        {#if mostrarModal}

        <div
            class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm px-5"
            onclick={(e) => {
                if (e.target === e.currentTarget) cerrarModal();
            }}
        >
    
            <div
                role="dialog"
                aria-modal="true"
                class="relative w-full max-w-md bg-[#0E131F] border border-white/10 rounded-2xl p-7 shadow-[0_0_50px_#00ff6615]"
            >
    
                <!-- CERRAR -->
                <button
                    type="button"
                    onclick={cerrarModal}
                    class="absolute top-4 right-4 text-gray-500 hover:text-white transition text-xl"
                >
                    <i class="fa-solid fa-xmark"></i>
                </button>
    
                <!-- ICONO -->
                <div class="w-16 h-16 mx-auto rounded-2xl bg-[#00ff66]/10 border border-[#00ff66]/20 flex items-center justify-center mb-6">
    
                    {#if tipoModal === "login"}
                        <i class="fa-solid fa-lock text-2xl text-[#00ff66]"></i>
                    {:else}
                        <i class="fa-solid fa-user-shield text-2xl text-red-400"></i>
                    {/if}
    
                </div>
    
                <div class="text-center">
    
                    {#if tipoModal === "login"}
    
                        <span class="text-[#00ff66] text-xs font-bold tracking-widest uppercase">
                            ACCESO RESTRINGIDO
                        </span>
    
                        <h2 class="text-2xl font-black text-white mt-3 mb-3">
                            ¡Un momento!
                        </h2>
    
                        <p class="text-gray-400 text-sm leading-relaxed mb-7">
                            Esta opción está disponible únicamente para usuarios registrados.
                            Inicia sesión o crea una cuenta para acceder a los análisis de PredictPro.
                        </p>
    
                        <button
                            type="button"
                            onclick={irLogin}
                            class="w-full py-3.5 rounded-xl bg-[#00ff66] text-black font-extrabold text-sm hover:bg-[#00e65c] transition"
                        >
                            Iniciar sesión / Registrarme
                        </button>
    
                    {:else if tipoModal === "inactivo"}
    
                        <span class="text-red-400 text-xs font-bold tracking-widest uppercase">
                            ACCESO NO DISPONIBLE
                        </span>
    
                        <h2 class="text-2xl font-black text-white mt-3 mb-3">
                            Cuenta no activa
                        </h2>
    
                        <p class="text-gray-400 text-sm leading-relaxed mb-7">
                            Tu cuenta no se encuentra activa actualmente.
                            Para volver a acceder a esta función, ponte en contacto
                            con el administrador de PredictPro.
                        </p>
    
                        <button
                            type="button"
                            onclick={cerrarModal}
                            class="w-full py-3.5 rounded-xl bg-[#00ff66] text-black font-extrabold text-sm hover:bg-[#00e65c] transition"
                        >
                            Entendido
                        </button>
    
                    {/if}
    
                </div>
            </div>
        </div>
    
        {/if}

        <!-- FILTROS DE COMPETICIÓN -->

        <section class="mb-2">

            <div class="flex flex-row xl:flex-row xl:items-center justify-between gap-5">

                <div>

                    <span class="text-[#00ff66] text-xs font-bold tracking-widest">
                        ANÁLISIS DE RENDIMIENTO
                    </span>

                    <h2 class="text-2xl font-black mt-1">
                        Historial de encuentros
                    </h2>

                    <p class="text-gray-500 text-sm mt-2">
                        {partidosFiltrados.length} encuentros encontrados
                    </p>

                </div>

                <!-- BOTONES DE FILTRO -->
               
             </div>

        </section>
        <h2 class="text-[#00ff66] text-xl font-bold tracking-widest">
            Filtros
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4 mt-4">

            <!-- COMPETICIÓN -->
            <div class="flex flex-col gap-2">
                <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Competición
                </label>

                <select
                    value={filtroCompeticion}
                    onchange={(e) => cambiarFiltro(e.currentTarget.value)}
                    class="w-full bg-[#111a22] border border-white/10 text-gray-300 text-sm rounded-lg px-3 py-3 outline-none focus:border-[#00ff66] transition"
                >
                    {#each competiciones as competicion}
                        <option value={competicion}>{competicion}</option>
                    {/each}
                </select>
            </div>

            <!-- PUNTUACIÓN DEL RIVAL -->
            <div class="flex flex-col gap-2">
                <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Estrellas del rival
                </label>

                <select
                    bind:value={filtroRival1}
                    class="w-full bg-[#111a22] border border-white/10 text-gray-300 text-sm rounded-lg px-3 py-3 outline-none focus:border-[#00ff66] transition"
                >
                    <option value="Todos">Todas las estrellas</option>
                    {#each [1, 2, 3, 4, 5] as puntuacion}
                        <option value={String(puntuacion)}>
                            {puntuacion} ★
                        </option>
                    {/each}
                </select>
            </div>

            <!-- ESTILO DEFENSIVO -->
            <div class="flex flex-col gap-2">
                <label class="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Defensa del rival
                </label>

                <select
                    bind:value={filtroEstiloDefensivo}
                    class="w-full bg-[#111a22] border border-white/10 text-gray-300 text-sm rounded-lg px-3 py-3 outline-none focus:border-[#00ff66] transition"
                >
                    <option value="Todos">Todos los estilos</option>
                    <option value="presion_alta">Presión alta</option>
                    <option value="bloque_medio">Bloque medio</option>
                    <option value="bloque_bajo">Bloque bajo</option>
                </select>
            </div>

        </div>

        <!-- GRID DE PARTIDOS -->

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-5">

            {#each partidosVisibles as partido (partido._id)}

        {@const estadisticasPartido = estadisticas.find(
            item => String(item.matchId) === String(partido._id)
        )}

        {@const estadisticasEquipo = estadisticasPartido?.estadisticas.filter(stat =>
            jugadores.some(jugador => String(jugador._id) === String(stat.player))
        ) || []}

                <article class="bg-[#111a22] border border-white/10 rounded-2xl overflow-hidden hover:border-[#00ff66]/40 transition duration-300">

                    <!-- CABECERA DEL PARTIDO -->

                    <div class="p-5 border-b border-white/10">

                        <div class="flex justify-between items-center mb-5">

                            <span class="text-[10px] font-bold tracking-widest text-gray-500 uppercase">
                                {partido.competicion || "Competición"}
                            </span>

                            <span class="text-[10px] text-[#00ff66] bg-[#00ff66]/10 px-2 py-1 rounded-md">
                                {partido.temporada || "Temporada"}
                            </span>

                        </div>

                        <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                            <!-- EQUIPO 1 -->

                            <div class="flex flex-col items-center text-center gap-2 min-w-0">

                                <img
                                    src={partido.team1?.escudo}
                                    alt={partido.team1?.nombre || "Equipo 1"}
                                    class="w-14 h-14 object-contain"
                                />

                                <span class="text-xs font-bold text-gray-300 line-clamp-2">
                                    {partido.team1?.nombre || "Equipo 1"}
                                </span>

                            </div>


                            <!-- RESULTADO -->

                            <div class="flex flex-col items-center">

                                <span class="text-[9px] text-gray-500 font-bold tracking-widest mb-1">
                                    RESULTADO
                                </span>

                                <div class="flex items-center gap-3 bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3">

                                    <span class="text-2xl font-black text-white tabular-nums">
                                        {partido.golesteam1 ?? 0}
                                    </span>

                                    <span class="text-gray-600 font-bold">
                                        :
                                    </span>

                                    <span class="text-2xl font-black text-white tabular-nums">
                                        {partido.golesteam2 ?? 0}
                                    </span>

                                </div>

                            </div>


                            <!-- EQUIPO 2 -->

                            <div class="flex flex-col items-center text-center gap-2 min-w-0">

                                <img
                                    src={partido.team2?.escudo}
                                    alt={partido.team2?.nombre || "Equipo 2"}
                                    class="w-14 h-14 object-contain"
                                />

                                <span class="text-xs font-bold text-gray-300 line-clamp-2">
                                    {partido.team2?.nombre || "Equipo 2"}
                                </span>

                            </div>

                        </div>

                    </div>


                    <!-- TABLA ESTADÍSTICA -->
           
                        <div class="p-4">

                            <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 mb-3">

                                <span class="text-[9px] text-gray-600 font-bold tracking-wider">
                                    ESTADÍSTICA
                                </span>

                                <span class="text-[9px] text-[#00ff66] font-bold text-center">
                                    LOCAL
                                </span>

                                <span class="text-[9px] text-[#00ff66] font-bold text-center">
                                    VISITANTE
                                </span>

                            </div>

                            <div class="space-y-1">

                                <!-- GOLES -->


                                <!-- CÓRNERS -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">Córners</span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.cornersteam1 ?? 0}
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.cornersteam2 ?? 0}
                                    </span>
                                </div>

                                <!-- FALTAS COMETIDAS -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">Faltas cometidas</span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.faltasTeam1 ?? 0}
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.faltasTeam2 ?? 0}
                                    </span>
                                </div>

                                <!-- JUGADORES CON FALTAS -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">
                                        Jugadores con faltas
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.jugadoresConFaltasTeam1 ?? 0}
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.jugadoresConFaltasTeam2 ?? 0}
                                    </span>
                                </div>

                                <!-- TIROS TOTALES -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">Tiros totales</span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.tirosTotalesTeam1 ?? 0}
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.tirosTotalesTeam2 ?? 0}
                                    </span>
                                </div>

                                <!-- TIROS A PUERTA -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">Tiros a puerta</span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.tirosPuertaTeam1 ?? 0}
                                    </span>
                                    <span class="text-center text-lg font-bold text-white">
                                        {partido.tirosPuertaTeam2 ?? 0}
                                    </span>
                                </div>

                                <!-- ESTILO OFENSIVO -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3 border-b border-white/5">
                                    <span class="text-xs text-gray-400 font-semibold">
                                        Estilo ofensivo
                                    </span>
                                    <span class="text-center text-[11px] text-[#00ff66] font-bold capitalize">
                                        {formatoEstilo(partido.estiloofteam1)}
                                    </span>
                                    <span class="text-center text-[11px] text-[#00ff66] font-bold capitalize">
                                        {formatoEstilo(partido.estiloofteam2)}
                                    </span>
                                </div>

                                <!-- ESTILO DEFENSIVO -->

                                <div class="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 py-3">
                                    <span class="text-xs text-gray-400 font-semibold">
                                        Estilo defensivo
                                    </span>
                                    <span class="text-center text-[11px] text-blue-400 font-bold capitalize">
                                        {formatoEstilo(partido.estilodefteam1)}
                                    </span>
                                    <span class="text-center text-[11px] text-blue-400 font-bold capitalize">
                                        {formatoEstilo(partido.estilodefteam2)}
                                    </span>
                                </div>

                            </div>

                        </div>
                        <div class="px-4 pb-5">

                            <button
                                onclick={() => editarEstilos(partido)}
                                class="w-full py-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold hover:bg-blue-500/20 transition"
                            >
                                ✏️ Editar estilos tácticos
                            </button>
                        
                        </div>
                        {#if partidoEditando === partido._id}

    <div class="mx-4 mb-5 p-4 rounded-xl bg-[#0b1117] border border-blue-500/20 space-y-4">

        <h3 class="text-sm font-bold text-white">
            ✏️ Modificar estilos tácticos
        </h3>

        <!-- EQUIPO LOCAL -->

        <div class="space-y-3">

            <p class="text-xs font-bold text-gray-400">
                {partido.team1?.nombre} · LOCAL
            </p>

            <div class="space-y-1">
                <label class="text-[10px] text-gray-500 uppercase">
                    Estilo ofensivo
                </label>

                <select
                    bind:value={estilosEditados.estiloofteam1}
                    class="w-full bg-[#111a22] border border-white/10 rounded-lg p-3 text-sm text-white"
                >
                    <option value="juego_interior">Juego interior</option>
                    <option value="juego_directo">Juego directo</option>
                    <option value="juego_exterior">Juego exterior</option>
                    <option value="contraataque">Contraataque</option>
                </select>
            </div>

            <div class="space-y-1">
                <label class="text-[10px] text-gray-500 uppercase">
                    Estilo defensivo
                </label>

                <select
                    bind:value={estilosEditados.estilodefteam1}
                    class="w-full bg-[#111a22] border border-white/10 rounded-lg p-3 text-sm text-white"
                >
                    <option value="presion_alta">Presión alta</option>
                    <option value="bloque_medio">Bloque medio</option>
                    <option value="bloque_bajo">Bloque bajo</option>
                </select>
            </div>

        </div>

        <div class="border-t border-white/10"></div>

        <!-- EQUIPO VISITANTE -->

        <div class="space-y-3">

            <p class="text-xs font-bold text-gray-400">
                {partido.team2?.nombre} · VISITANTE
            </p>

            <div class="space-y-1">
                <label class="text-[10px] text-gray-500 uppercase">
                    Estilo ofensivo
                </label>

                <select
                    bind:value={estilosEditados.estiloofteam2}
                    class="w-full bg-[#111a22] border border-white/10 rounded-lg p-3 text-sm text-white"
                >
                    <option value="juego_interior">Juego interior</option>
                    <option value="juego_directo">Juego directo</option>
                    <option value="juego_exterior">Juego exterior</option>
                    <option value="contraataque">Contraataque</option>
                </select>
            </div>

            <div class="space-y-1">
                <label class="text-[10px] text-gray-500 uppercase">
                    Estilo defensivo
                </label>

                <select
                    bind:value={estilosEditados.estilodefteam2}
                    class="w-full bg-[#111a22] border border-white/10 rounded-lg p-3 text-sm text-white"
                >
                    <option value="presion_alta">Presión alta</option>
                    <option value="bloque_medio">Bloque medio</option>
                    <option value="bloque_bajo">Bloque bajo</option>
                </select>
            </div>

        </div>

        {#if errorEstilos}
            <p class="text-xs text-red-400">
                {errorEstilos}
            </p>
        {/if}

        <div class="grid grid-cols-2 gap-3">

            <button
                onclick={cancelarEdicion}
                disabled={guardandoEstilos}
                class="py-3 rounded-lg bg-white/5 text-gray-400 text-xs font-bold"
            >
                Cancelar
            </button>

            <button
                onclick={guardarEstilos}
                disabled={guardandoEstilos}
                class="py-3 rounded-lg bg-[#00ff66] text-black text-xs font-bold disabled:opacity-50"
            >
                {guardandoEstilos ? "Guardando..." : "Guardar cambios"}
            </button>

        </div>

    </div>

{/if}
                    {#if tokenUser}
                    <!-- REGISTRO DE ESTADÍSTICAS INDIVIDUALES -->
                        <div class="p-4 border-t border-white/5">

                            {#if partido.estadisticasRegistradas === true || partidosRegistradosLocal.has(String(partido._id))}

                                <div class="flex items-center justify-center gap-2 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-bold">
                                    <span>✓</span>
                                    ESTADÍSTICAS REGISTRADAS
                                </div>

                            {:else}

                                <button
                                    type="button"
                                    onclick={() => abrirModalEstadisticas(partido)}
                                    class="w-full py-3 rounded-xl bg-[#00ff66] text-[#0b1117] font-black text-xs hover:bg-[#00e65c] transition"
                                >
                                    + AÑADIR ESTADÍSTICAS DE JUGADORES
                                </button>

                            {/if}

                        </div>
                        <!-- ESTADÍSTICAS INDIVIDUALES DEL EQUIPO -->

                        <div class="p-4 border-t border-white/5 flex flex-col  ">

                            <h3 class="text-xs font-black text-center text-[#383ddd] mb-4">
                                RENDIMIENTO DE JUGADORES
                            </h3>

                            {#each estadisticasEquipo as stat (stat._id)}

                                {@const jugador = jugadores.find(
                                    j => String(j._id) === String(stat.player)
                                )}                          
                            {#if jugador}
                            <div class="py-3 border-b border-white/5">
                                <div class="overflow-x-auto">
                                    <table class="w-full text-center border-collapse">
                                        <thead>
                                            <tr class="text-[10px] uppercase tracking-wider text-gray-500 border-b border-white/10">
                                                <th class="text-left py-3 px-2 font-bold">Jugador</th>
                                                <th class="px-2 py-3 font-bold">Titular</th>
                                                <th class="px-2 py-3 font-bold">Min.</th>
                                                <th class="px-2 py-3 font-bold">Gol</th>
                                                <th class="px-2 py-3 font-bold">Asist.</th>
                                                <th class="px-2 py-3 font-bold">Tiros</th>
                                                <th class="px-2 py-3 font-bold">A puerta</th>
                                                <th class="px-2 py-3 font-bold">F.Recibida</th>
                                                <th class="px-2 py-3 font-bold">F.Cometida</th>
                                                <th class="px-2 py-3 font-bold">Valoración</th>
                                            </tr>
                                        </thead>
                                
                                        <tbody>
                                            <tr class="border-b border-white/5 hover:bg-white/[0.03] transition">
                                                <td class="text-left py-3 px-2">
                                                    <div class="flex flex-col">
                                                        <span class="text-xs font-bold text-green-400">
                                                            {jugador.nombre} {jugador.apellidos}
                                                        </span>
                                                        <span class="text-[9px] text-white uppercase">
                                                            {jugador.posicion}
                                                        </span>
                                                    </div>
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.titular ? "Sí" : "No"}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.minutosjugados ?? 0}'
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.goles ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.asistencias ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.tirostotales ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.tirospuerta ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.faltasrecibidaspartido ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-white px-2">
                                                    {stat.faltascometidaspartido ?? 0}
                                                </td>
                                
                                                <td class="text-sm font-bold text-green-400 px-2">
                                                    {(stat.valoracion ?? 0).toFixed(1)}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            {/if}
                            {/each}

                        </div>
                    {/if}
                </article>

            {/each}

        </div>


        <!-- SIN PARTIDOS -->

        {#if partidosFiltrados.length === 0}

            <div class="text-center py-16 border border-white/10 rounded-2xl">

                <p class="text-gray-500">
                    No hay encuentros registrados en esta competición.
                </p>

            </div>

        {/if}


        <!-- BOTÓN VER MÁS -->

        {#if partidosFiltrados.length > 3}

            <div class="flex justify-center mt-8">

                <button
                    onclick={() => mostrarTodos = !mostrarTodos}
                    class="px-8 py-3 rounded-xl bg-[#111a22] border border-[#00ff66]/30 text-[#00ff66] font-bold text-sm hover:bg-[#00ff66] hover:text-[#0b1117] transition duration-300"
                >

                    {mostrarTodos
                        ? "Ver menos"
                        : "Ver todos los partidos"}

                    <span class="ml-2">
                        {mostrarTodos ? "↑" : "↓"}
                    </span>

                </button>

            </div>

        {/if}

    </div>
    <!-- PLANTILLA DE JUGADORES -->

    <section class="mt-12  ">

        <!-- CABECERA -->
        <div class="flex flex-col md:flex-row md:items-end justify-between mb-7 gap-3">
            <div>
                <span class="text-[#00ff66] text-xs font-bold tracking-[3px]">
                    PREDICTPRO / PLAYER DATA
                </span>
                <h2 class="text-2xl font-black mt-2 text-white">
                    Rendimiento de jugadores
                </h2>
                <p class="text-gray-500 text-sm mt-2">
                    Análisis individual de rendimiento y estadísticas.
                </p>
            </div>

            <span class="text-xs text-gray-500 bg-[#111a22] border border-white/10 px-4 py-2 rounded-lg">
                {jugadores.length} jugadores registrados
            </span>
        </div>

        <!-- GRID -->
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-5">

            
        {#each jugadores as jugador (jugador._id)}
        {@const rendimiento = obtenerRendimientoPorEstrellas(jugador)}
            {@const perfil = obtenerPerfilJugador(jugador)}
            {@const datos = rendimiento[Number(estrellaSeleccionada)]}
            {@const constancia = datos.constancia}      

            <article class="relative bg-[#111a22] rounded-2xl border border-white/10 overflow-hidden group hover:border-[#00ff66]/50 transition-all duration-300">

                <!-- AVATAR PRINCIPAL -->
                <div class="relative h-[340px] sm:h-[380px] overflow-hidden bg-[#080d12]">

                    <img
                        src="/imagenes/avatar.png"
                        alt="Avatar de {jugador.nombre}"
                        class="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />

                    <!-- DEGRADADO -->
                    <div class="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-[#111a22]"></div>

                    <div class="absolute inset-0 bg-gradient-to-r from-[#00ff66]/5 to-transparent"></div>

                    <!-- LÍNEA VERDE LATERAL -->
                    <div class="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-transparent via-[#00ff66] to-transparent opacity-80"></div>

                    <!-- IDENTIDAD PREDICTPRO -->
                    <div class="absolute top-4 left-5">
                        <span class="text-[10px] font-black tracking-[3px] text-[#00ff66]">
                            PREDICTPRO PLAYER
                        </span>
                    </div>

                    <!-- IDENTIFICADOR -->
                    <div class="absolute top-4 right-4 border border-[#00ff66]/40 rounded-lg px-3 py-1.5 bg-black/50 backdrop-blur-md">
                        <span class="text-xs font-black tracking-widest text-white">
                            PP<span class="text-[#00ff66]">.</span>
                        </span>
                    </div>

                    <!-- NOMBRE Y POSICIÓN -->
                    <div class="absolute bottom-0 left-0 right-0 p-5 sm:p-6">

                        <span class="text-[9px] text-gray-300 font-bold tracking-[3px]">
                            PERFIL DEL JUGADOR
                        </span>

                        <h3 class="text-2xl sm:text-3xl font-black text-white mt-2 leading-tight drop-shadow-lg">
                            {jugador.nombre}
                            <span class="block text-[#00ff66]">
                                {jugador.apellidos}
                            </span>
                        </h3>

                        <div class="flex items-center gap-3 mt-4">

                            <span class="inline-block text-[10px] font-black uppercase tracking-wider text-white bg-[#00ff66]/10 border border-[#00ff66]/30 px-3 py-1.5 rounded-md backdrop-blur-md">
                                {jugador.posicion || "Sin posición"}
                            </span>

                            <span class="text-[10px] text-gray-400 font-bold tracking-wider">
                                PLAYER PROFILE
                            </span>

                        </div>

                    </div>

                    <!-- DETALLE DECORATIVO -->
                    <div class="absolute bottom-0 right-0 w-24 h-1 bg-gradient-to-l from-[#00ff66] to-transparent"></div>

                </div>


                <!-- CONTENIDO ESTADÍSTICO -->
                <div class="p-5">

                    <!-- ESTADÍSTICA PRINCIPAL -->
                    <div class="grid grid-cols-2 gap-3">

                        <!-- GOLES -->
                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5 hover:border-[#00ff66]/30 transition-colors">
                            <span class="text-[10px] text-gray-500 font-bold tracking-wider">
                                GOLES
                            </span>

                            <div class="flex items-end justify-between mt-2">
                                <span class="text-3xl font-black text-[#00ff66]">
                                    {jugador.goles ?? 0}
                                </span>
                                <span class="text-[10px] text-gray-600 mb-1">GOL</span>
                            </div>
                        </div>

                        <!-- ASISTENCIAS -->
                        <div class="bg-[#0b1117] rounded-xl p-4 border border-white/5 hover:border-[#00ff66]/30 transition-colors">
                            <span class="text-[10px] text-gray-500 font-bold tracking-wider">
                                ASISTENCIAS
                            </span>

                            <div class="flex items-end justify-between mt-2">
                                <span class="text-3xl font-black text-white">
                                    {jugador.asistencias ?? 0}
                                </span>
                                <span class="text-[10px] text-gray-600 mb-1">AST</span>
                            </div>
                        </div>

                    </div>


                    <!-- ESTADÍSTICAS SECUNDARIAS -->
                    <div class="mt-6">

                        <div class="flex justify-between items-center mb-4">
                            <span class="text-[10px] text-gray-400 font-bold tracking-widest">
                                DATOS DE RENDIMIENTO GLOBAL
                            </span>

                            <span class="text-[9px] text-[#00ff66] font-bold">
                                ESTADÍSTICAS
                            </span>
                        </div>

                        <div class="space-y-3">

                            <!-- ENCUENTROS -->
                            <div class="flex justify-between items-center">
                                <span class="text-xs text-gray-400">Encuentros disputados</span>
                                <span class="text-sm font-bold text-white tabular-nums">
                                    {jugador.encuentros ?? 0}
                                </span>
                            </div>

                            <div class="h-px bg-white/5"></div>

                            <!-- TIROS -->
                            <div class="flex justify-between items-center">
                                <span class="text-xs text-gray-400">Tiros a puerta</span>
                                <span class="text-sm font-bold text-white tabular-nums">
                                    {jugador.tirospuerta ?? 0}
                                </span>
                            </div>

                            <div class="h-px bg-white/5"></div>

                            <!-- FALTAS RECIBIDAS -->
                            <div class="flex justify-between items-center">
                                <span class="text-xs text-gray-400">Faltas recibidas</span>
                                <span class="text-sm font-bold text-blue-400 tabular-nums">
                                    {jugador.faltasrecibidas ?? 0}
                                </span>
                            </div>

                            <div class="h-px bg-white/5"></div>

                            <!-- FALTAS COMETIDAS -->
                            <div class="flex justify-between items-center">
                                <span class="text-xs text-gray-400">Faltas cometidas</span>
                                <span class="text-sm font-bold text-red-400 tabular-nums">
                                    {jugador.faltascometidas ?? 0}
                                </span>
                            </div>

                        </div>

                    </div>


                    <!-- PERFIL ESTADÍSTICO -->
            
                    
                    {#if tokenUser}

                    <!-- RENDIMIENTO SEGÚN ESTRELLAS DEL RIVAL -->
                
                    <div class="mt-6 pt-5 border-t border-white/10">
                
                        <!-- CABECERA -->
                
                        <div class="flex justify-between items-center mb-4">
                            <h4 class="text-xs font-bold text-gray-400 text-center uppercase tracking-wider">
                                Datos de Rendimiento por nivel del rival
                            </h4>
                        </div>
                
                        <!-- SELECTOR DE ESTRELLAS -->
                
                        <div class="mb-4">
                            <label class="block text-[10px] text-gray-500 uppercase font-bold mb-2">
                                Seleccionar nivel del rival
                            </label>
                
                            <select
                                bind:value={estrellaSeleccionada}
                                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-yellow-400 outline-none focus:border-[#00ff66] transition"
                            >
                                <option value="1">★ · 1 estrella</option>
                                <option value="2">★★ · 2 estrellas</option>
                                <option value="3">★★★ · 3 estrellas</option>
                                <option value="4">★★★★ · 4 estrellas</option>
                                <option value="5">★★★★★ · 5 estrellas</option>
                            </select>
                        </div>
                
                        <!-- DATOS SEGÚN NIVEL SELECCIONADO -->
                
                        {#if rendimiento[Number(estrellaSeleccionada)]}
                
                            {@const datos = rendimiento[Number(estrellaSeleccionada)]}
                
                            <div class="bg-[#0b1117] border border-white/5 rounded-xl p-3">
                
                                <!-- CABECERA DE ESTRELLAS -->
                
                                <div class="flex justify-between items-center mb-3">
                                    <span class="text-sm font-bold text-yellow-400">
                                        {"★".repeat(Number(estrellaSeleccionada))}
                                    </span>
                
                                    <span class="text-[10px] text-gray-500">
                                        {datos.general.encuentros} encuentros
                                    </span>
                                </div>
                
                                <!-- RESUMEN GENERAL -->
                
                                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">

                                    <!-- GOLES -->
                                
                                    <div class="bg-[#111a22] rounded-xl p-3">
                                        <span class="text-[9px] text-gray-500 uppercase">Goles / partido</span>
                                
                                        <p class="text-lg font-black text-[#00ff66]">
                                            {datos.general.goles ?? "—"}
                                        </p>
                                
                                        <span class="text-xs text-gray-400">
                                            {obtenerPerfilJugador({
                                                ...jugador,
                                                encuentros: datos.general.encuentros,
                                                goles: (datos.general.goles ?? 0) * datos.general.encuentros
                                            }).goles.categoria}
                                        </span>
                                    </div>
                                
                                    <!-- ASISTENCIAS -->
                                
                                    <div class="bg-[#111a22] rounded-xl p-3">
                                        <span class="text-[9px] text-gray-500 uppercase">Asistencias / partido</span>
                                
                                        <p class="text-lg font-black text-white">
                                            {datos.general.asistencias ?? "—"}
                                        </p>
                                
                                        <span class="text-xs text-gray-400">
                                            {obtenerPerfilJugador({
                                                ...jugador,
                                                encuentros: datos.general.encuentros,
                                                asistencias: (datos.general.asistencias ?? 0) * datos.general.encuentros
                                            }).asistencias.categoria}
                                        </span>
                                    </div>
                                
                                    <!-- TIROS A PUERTA -->
                                
                                    <div class="bg-[#111a22] rounded-xl p-3">
                                        <span class="text-[9px] text-gray-500 uppercase">Tiros a puerta</span>
                                
                                        <p class="text-lg font-black text-purple-400">
                                            {datos.general.tirospuerta ?? "—"}
                                        </p>
                                
                                        <span class="text-xs text-gray-400">
                                            {obtenerPerfilJugador({
                                                ...jugador,
                                                encuentros: datos.general.encuentros,
                                                tirospuerta: (datos.general.tirospuerta ?? 0) * datos.general.encuentros
                                            }).tirospuerta.categoria}
                                        </span>
                                    </div>
                                
                                    <!-- FALTAS RECIBIDAS -->
                                
                                    <div class="bg-[#111a22] rounded-xl p-3">
                                        <span class="text-[9px] text-gray-500 uppercase">Faltas recibidas</span>
                                
                                        <p class="text-lg font-black text-blue-400">
                                            {datos.general.faltasrecibidas ?? "—"}
                                        </p>
                                
                                        <span class="text-xs text-gray-400">
                                            {obtenerPerfilJugador({
                                                ...jugador,
                                                encuentros: datos.general.encuentros,
                                                faltasrecibidas: (datos.general.faltasrecibidas ?? 0) * datos.general.encuentros
                                            }).faltasrecibidas.categoria}
                                        </span>
                                    </div>
                                
                                    <!-- FALTAS COMETIDAS -->
                                
                                    <div class="bg-[#111a22] rounded-xl p-3">
                                        <span class="text-[9px] text-gray-500 uppercase">Faltas cometidas</span>
                                
                                        <p class="text-lg font-black text-red-400">
                                            {datos.general.faltascometidas ?? "—"}
                                        </p>
                                
                                        <span class="text-xs text-gray-400">
                                            {obtenerPerfilJugador({
                                                ...jugador,
                                                encuentros: datos.general.encuentros,
                                                faltascometidas: (datos.general.faltascometidas ?? 0) * datos.general.encuentros
                                            }).faltascometidas.categoria}
                                        </span>
                                    </div>
                                
                                </div>
                
                                <!-- COMPARATIVA LOCAL / VISITANTE -->
                
                                <div class="mt-5">
                
                                    <h5 class="text-[10px] font-bold text-gray-400 uppercase text-center tracking-wider mb-3">
                                        Rendimiento Local/visitante
                                    </h5>
                
                                    <div class="bg-[#0b1117] rounded-xl border border-white/5 overflow-hidden">
                
                                        <!-- CABECERAS -->
                
                                        <div class="grid grid-cols-3 bg-[#111a22] px-3 py-3">
                                            <span class="text-[9px] text-gray-500 uppercase">Estadística</span>
                
                                            <span class="text-[10px] text-[#00ff66] font-bold text-center">
                                                LOCAL
                                            </span>
                
                                            <span class="text-[10px] text-blue-400 font-bold text-center">
                                                VISITANTE
                                            </span>
                                        </div>
                
                                        <!-- GOLES -->
                
                                        <div class="grid grid-cols-3 items-center px-3 py-3 border-t border-white/5">
                                            <span class="text-xs text-gray-300">Goles</span>
                
                                            <span class="text-sm font-bold text-white text-center">
                                                {datos.local.goles ?? "—"}
                                            </span>
                
                                            <span class="text-sm font-bold text-white text-center">
                                                {datos.visitante.goles ?? "—"}
                                            </span>
                                        </div>
                
                                        <!-- TIROS A PUERTA -->
                
                                        <div class="grid grid-cols-3 items-center px-3 py-3 border-t border-white/5">
                                            <span class="text-xs text-gray-300">Tiros a puerta</span>
                
                                            <span class="text-sm font-bold text-purple-400 text-center">
                                                {datos.local.tirospuerta ?? "—"}
                                            </span>
                
                                            <span class="text-sm font-bold text-purple-400 text-center">
                                                {datos.visitante.tirospuerta ?? "—"}
                                            </span>
                                        </div>
                
                                        <!-- FALTAS RECIBIDAS -->
                
                                        <div class="grid grid-cols-3 items-center px-3 py-3 border-t border-white/5">
                                            <span class="text-xs text-gray-300">Faltas recibidas</span>
                
                                            <span class="text-sm font-bold text-blue-400 text-center">
                                                {datos.local.faltasrecibidas ?? "—"}
                                            </span>
                
                                            <span class="text-sm font-bold text-blue-400 text-center">
                                                {datos.visitante.faltasrecibidas ?? "—"}
                                            </span>
                                        </div>
                
                                        <!-- FALTAS COMETIDAS -->
                
                                        <div class="grid grid-cols-3 items-center px-3 py-3 border-t border-white/5">
                                            <span class="text-xs text-gray-300">Faltas cometidas</span>
                
                                            <span class="text-sm font-bold text-red-400 text-center">
                                                {datos.local.faltascometidas ?? "—"}
                                            </span>
                
                                            <span class="text-sm font-bold text-red-400 text-center">
                                                {datos.visitante.faltascometidas ?? "—"}
                                            </span>
                                        </div>
                
                                        <!-- ENCUENTROS -->
                
                                        <div class="grid grid-cols-3 items-center px-3 py-3 border-t border-white/5">
                                            <span class="text-xs text-gray-500">Encuentros</span>
                
                                            <span class="text-xs font-bold text-[#00ff66] text-center">
                                                {datos.local.encuentros}
                                            </span>
                
                                            <span class="text-xs font-bold text-blue-400 text-center">
                                                {datos.visitante.encuentros}
                                            </span>
                                        </div>
                
                                    </div>
                                </div>
                
                            </div>
                
                        {:else}
                
                            <p class="text-center text-gray-500 text-xs py-4">
                                No hay datos disponibles para esta puntuación.
                            </p>
                
                        {/if}
                
                    </div>
                   
<div class="mt-4 border-t border-white/10 pt-4">

    <h4 class="text-xs font-black text-white uppercase mb-3">
        Regularidad de participación
    </h4>

    {#each [
        { nombre: "Goles", dato: "goles", icono: "⚽" },
        { nombre: "Asistencias", dato: "asistencias", icono: "🎯" },
        { nombre: "Tiros a puerta", dato: "tirospuerta", icono: "🥅" },
        { nombre: "Faltas recibidas", dato: "faltasrecibidas", icono: "🟢" },
        { nombre: "Faltas cometidas", dato: "faltascometidas", icono: "🟨" }
    ] as item}

        <div class="mb-4 bg-[#0b1117] rounded-xl p-3 border border-white/5">

            <div class="flex items-center gap-2 mb-3">
                <span>{item.icono}</span>
                <span class="text-xs font-bold text-white">
                    {item.nombre}
                </span>
            </div>

            <div class="grid grid-cols-3 gap-2">

                {#each [
                    { nombre: "General", datos: constancia.general },
                    { nombre: "Local", datos: constancia.local },
                    { nombre: "Visitante", datos: constancia.visitante }
                ] as contexto}

                    {@const resultado = contexto.datos[item.dato]}

                    <div class="flex flex-col items-center gap-1">

                        <span class="text-[9px] uppercase text-gray-500 font-bold">
                            {contexto.nombre}
                        </span>

                        <span class="text-sm font-black text-white">
                            {resultado.porcentaje}%
                        </span>

                        <span class="text-[9px] text-gray-500">
                            {resultado.participaciones}/{contexto.datos.encuentros}
                        </span>

                        <span
                            class="text-[9px] font-bold text-center"
                            class:text-green-400={resultado.categoria === "Muy regular"}
                            class:text-yellow-400={resultado.categoria === "Irregular"}
                            class:text-red-400={resultado.categoria === "Muy irregular"}
                            class:text-gray-500={resultado.categoria === "Sin datos"}
                        >
                            {resultado.categoria}
                        </span>

                    </div>

                {/each}

            </div>
        </div>

    {/each}

</div>

                {/if}
                
                <!-- FOOTER -->
                
                <div class="px-5 py-4 bg-[#0b1117] border-t border-white/5 flex justify-between items-center mt-2">
                
                    <span class="text-[9px] text-gray-500 font-black tracking-[3px]">
                        PREDICTPRO
                    </span>
                
                    <span class="text-[9px] text-[#00ff66] font-bold tracking-wider">
                        PLAYER ANALYSIS
                    </span>
                
                </div>
                
                </article>
                
                {#if jugadores.length === 0}
                
                    <div class="text-center py-16 border border-white/10 rounded-2xl">
                        <p class="text-gray-500 text-sm">
                            No hay jugadores registrados para este equipo.
                        </p>
                    </div>
                
                {/if}
                
                {/each}
                
                </div>

       

    </section>

    {#if modalEstadisticas}

    <div
        class="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 md:p-6"
        role="presentation"
        onclick={cerrarModalEstadisticas}
    >

        <div
            class="bg-[#0b1117] border border-white/10 rounded-2xl w-full max-w-7xl max-h-[94vh] overflow-y-auto shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-estadisticas"
            onclick={(e) => e.stopPropagation()}
        >

            <!-- CABECERA -->

            <div class="sticky top-0 z-20 bg-[#111a22] border-b border-white/10 p-5 md:p-6 flex justify-between items-center gap-4">

                <div>
                    <span class="text-[#00ff66] text-[10px] font-bold tracking-[3px]">
                        PREDICTPRO / PLAYER MATCH DATA
                    </span>

                    <h2
                        id="titulo-estadisticas"
                        class="text-xl md:text-2xl font-black mt-2"
                    >
                        Estadísticas individuales
                    </h2>

                    <p class="text-gray-500 text-xs mt-1">
                        {partidoSeleccionado?.team1?.nombre}
                        vs
                        {partidoSeleccionado?.team2?.nombre}
                    </p>
                </div>

                <button
                    type="button"
                    onclick={cerrarModalEstadisticas}
                    disabled={guardandoEstadisticas}
                    class="w-10 h-10 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:border-red-500 transition"
                >
                    ✕
                </button>

            </div>


            <div class="p-5 md:p-7 space-y-8">

                <!-- INFORMACIÓN DEL ENCUENTRO -->

                {#if partidoSeleccionado}

                    <div class="grid grid-cols-3 items-center gap-3 bg-[#111a22] border border-white/5 rounded-2xl p-5">

                        <div class="flex flex-col items-center text-center gap-2">

                            <img
                                src={partidoSeleccionado.team1?.escudo}
                                alt={partidoSeleccionado.team1?.nombre}
                                class="w-16 h-16 object-contain"
                            />

                            <span class="text-xs font-bold">
                                {partidoSeleccionado.team1?.nombre}
                            </span>

                        </div>

                        <div class="text-center">

                            <span class="text-[9px] text-gray-500 font-bold tracking-widest">
                                RESULTADO
                            </span>

                            <p class="text-2xl font-black mt-2">
                                {partidoSeleccionado.golesteam1}
                                -
                                {partidoSeleccionado.golesteam2}
                            </p>

                            <span class="text-[9px] text-[#00ff66]">
                                {partidoSeleccionado.competicion}
                            </span>

                        </div>

                        <div class="flex flex-col items-center text-center gap-2">

                            <img
                                src={partidoSeleccionado.team2?.escudo}
                                alt={partidoSeleccionado.team2?.nombre}
                                class="w-16 h-16 object-contain"
                            />

                            <span class="text-xs font-bold">
                                {partidoSeleccionado.team2?.nombre}
                            </span>

                        </div>

                    </div>

                {/if}


                {#if cargandoJugadores}

                    <div class="py-16 text-center">
                        <p class="text-[#00ff66] font-bold animate-pulse">
                            CARGANDO PLANTILLAS...
                        </p>

                        <p class="text-gray-500 text-xs mt-2">
                            Obteniendo jugadores de ambos equipos
                        </p>
                    </div>

                {:else}

                    <!-- EQUIPO LOCAL -->

                    <section>

                        <div class="flex items-center gap-3 mb-5">

                            <img
                                src={partidoSeleccionado?.team1?.escudo}
                                alt=""
                                class="w-10 h-10 object-contain"
                            />

                            <div>
                                <h3 class="font-black text-white">
                                    {partidoSeleccionado?.team1?.nombre}
                                </h3>

                                <p class="text-[10px] text-gray-500">
                                    {jugadoresTeam1.length} jugadores disponibles
                                </p>
                            </div>

                        </div>


                        <div class="space-y-3">

                            {#each registrosEstadisticas.filter(j => String(j.equipoId) === String(partidoSeleccionado?.team1?._id)) as jugador (jugador.player)}

                                <div class="bg-[#111a22] border border-white/10 rounded-xl p-4">

                                    <div class="flex items-center gap-3 mb-4">

                                        <input
                                            type="checkbox"
                                            bind:checked={jugador.seleccionado}
                                            class="w-5 h-5 accent-[#00ff66]"
                                        />

                                        <div class="flex-1 min-w-0">

                                            <p class="text-sm font-bold text-white">
                                                {jugador.nombre} {jugador.apellidos}
                                            </p>

                                            <p class="text-[10px] text-gray-500">
                                                {jugador.posicion || "Sin posición"}
                                            </p>

                                        </div>

                                        {#if jugador.seleccionado}
                                            <span class="text-[9px] text-[#00ff66] font-bold">
                                                SELECCIONADO
                                            </span>
                                        {/if}

                                    </div>


                                    <!-- Formulario estadisticas -->
                                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Minutos jugados
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="120"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.minutosjugados}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Titular
                                            </label>
                                            <input
                                                type="checkbox"
                                                disabled={!jugador.seleccionado}
                                                bind:checked={jugador.titular}
                                                class="w-5 h-5 accent-[#00ff66]"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Goles
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.goles}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Asistencias
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.asistencias}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Tiros totales
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.tirostotales}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Tiros a puerta
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.tirospuerta}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Faltas cometidas
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.faltascometidaspartido}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Faltas recibidas
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.faltasrecibidaspartido}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Valoración (0-10)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="10"
                                                step="0.1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.valoracion}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                    </div>
                                    <!-- Fin Formulario estadisticas -->

                                </div>

                            {/each}

                            {#if jugadoresTeam1.length === 0}
                                <p class="text-gray-500 text-sm text-center py-5">
                                    No hay jugadores registrados en este equipo.
                                </p>
                            {/if}

                        </div>

                    </section>


                    <!-- EQUIPO VISITANTE -->

                    <section>

                        <div class="flex items-center gap-3 mb-5">

                            <img
                                src={partidoSeleccionado?.team2?.escudo}
                                alt=""
                                class="w-10 h-10 object-contain"
                            />

                            <div>
                                <h3 class="font-black text-white">
                                    {partidoSeleccionado?.team2?.nombre}
                                </h3>

                                <p class="text-[10px] text-gray-500">
                                    {jugadoresTeam2.length} jugadores disponibles
                                </p>
                            </div>

                        </div>


                        <div class="space-y-3">

                            {#each registrosEstadisticas.filter(j => String(j.equipoId) === String(partidoSeleccionado?.team2?._id)) as jugador (jugador.player)}

                                <div class="bg-[#111a22] border border-white/10 rounded-xl p-4">

                                    <div class="flex items-center gap-3 mb-4">

                                        <input
                                            type="checkbox"
                                            bind:checked={jugador.seleccionado}
                                            class="w-5 h-5 accent-[#00ff66]"
                                        />

                                        <div class="flex-1 min-w-0">

                                            <p class="text-sm font-bold text-white">
                                                {jugador.nombre} {jugador.apellidos}
                                            </p>

                                            <p class="text-[10px] text-gray-500">
                                                {jugador.posicion || "Sin posición"}
                                            </p>

                                        </div>

                                        {#if jugador.seleccionado}
                                            <span class="text-[9px] text-[#00ff66] font-bold">
                                                SELECCIONADO
                                            </span>
                                        {/if}

                                    </div>


                                    <!--Formulario jugadores visitante -->
                                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Minutos jugados
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="120"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.minutosjugados}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Titular
                                            </label>
                                            <input
                                                type="checkbox"
                                                disabled={!jugador.seleccionado}
                                                bind:checked={jugador.titular}
                                                class="w-5 h-5 accent-[#00ff66]"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Goles
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.goles}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Asistencias
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.asistencias}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Tiros totales
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.tirostotales}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Tiros a puerta
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.tirospuerta}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Faltas cometidas
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.faltascometidaspartido}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Faltas recibidas
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.faltasrecibidaspartido}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                        <div>
                                            <label class="text-[10px] text-white font-bold block mb-1">
                                                Valoración (0-10)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="10"
                                                step="0.1"
                                                disabled={!jugador.seleccionado}
                                                bind:value={jugador.valoracion}
                                                class="w-full bg-[#0b1117] border border-white/10 rounded-lg p-2 text-white text-sm disabled:opacity-30"
                                            />
                                        </div>

                                    </div>
                                        <!-- Fin formularios jugadores visitante -->

                                </div>

                            {/each}

                            {#if jugadoresTeam2.length === 0}
                                <p class="text-gray-500 text-sm text-center py-5">
                                    No hay jugadores registrados en este equipo.
                                </p>
                            {/if}

                        </div>

                    </section>

                {/if}


                <!-- MENSAJES -->

                {#if errorEstadisticas}

                    <div class="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
                        {errorEstadisticas}
                    </div>

                {/if}


                <!-- BOTONES -->

                <div class="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">

                    <button
                        type="button"
                        onclick={cerrarModalEstadisticas}
                        disabled={guardandoEstadisticas}
                        class="flex-1 py-4 rounded-xl border border-white/10 text-gray-400 font-bold text-xs hover:bg-white/5 transition"
                    >
                        CANCELAR
                    </button>

                    <button
                        type="button"
                        onclick={guardarEstadisticas}
                        disabled={cargandoJugadores || guardandoEstadisticas}
                        class="flex-1 py-4 rounded-xl bg-[#00ff66] text-[#0b1117] font-black text-xs hover:bg-[#00e65c] disabled:opacity-40 transition"
                    >
                        {guardandoEstadisticas
                            ? "GUARDANDO..."
                            : "REGISTRAR ESTADÍSTICAS"}
                    </button>

                </div>

            </div>

        </div>

    </div>

    {/if}

    {#if modalAnalisis}
        <div
            class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6"
            role="presentation"
            onclick={cerrarAnalisis}
            onkeydown={(e) => {
                if (e.key === "Escape") cerrarAnalisis();
            }}
        >
            <div
                class="bg-[#0b1117] border border-white/10 rounded-2xl w-full max-w-7xl max-h-[92vh] overflow-y-auto shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-analisis"
                onclick={(e) => e.stopPropagation()}
                onkeydown={(e) => e.stopPropagation()}
            >

                <!-- CABECERA -->
                <div class="sticky top-0 z-10 bg-[#111a22] border-b border-white/10 p-5 md:p-7 flex justify-between items-center gap-4">

                    <div>
                        <span class="text-[#00ff66] text-[10px] font-bold tracking-[3px]">
                            PREDICTPRO / ADVANCED ANALYTICS
                        </span>

                        <h2 id="titulo-analisis" class="text-xl md:text-2xl font-black text-white mt-2">
                            Análisis de comportamiento
                        </h2>

                        <p class="text-xs text-gray-500 mt-1">
                            {club?.nombre} · Rendimiento según el perfil del rival
                        </p>
                    </div>

                    <button
                        onclick={cerrarAnalisis}
                        aria-label="Cerrar análisis"
                        class="w-10 h-10 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:border-red-500 transition"
                    >
                        ✕
                    </button>

                </div>

                <div class="p-5 md:p-7 space-y-8">

                    <!-- FILTROS -->
                    <section>
                        <div class="flex justify-between items-center mb-4 gap-3">
                            <h3 class="text-white font-black text-sm">
                                FILTRAR PERFIL DEL RIVAL
                            </h3>

                            <button
                                onclick={reiniciarFiltrosRival}
                                class="text-xs text-[#00ff66] hover:underline"
                            >
                                Reiniciar filtros
                            </button>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">

                            <div>
                                <label class="text-xs text-gray-500 block mb-2">
                                    Puntuación del rival
                                </label>

                                <select
                                    bind:value={filtroPuntuacionRival}
                                    class="w-full bg-[#111a22] border border-white/10 rounded-xl p-3 text-white text-sm"
                                >
                                    <option value="Todos">Todas las puntuaciones</option>
                                    {#each [1,2,3,4,5] as estrella}
                                        <option value={String(estrella)}>
                                            {estrella} estrellas
                                        </option>
                                    {/each}
                                </select>
                            </div>

                            <div>
                                <label class="text-xs text-gray-500 block mb-2">
                                    Estilo defensivo
                                </label>

                                <select
                                bind:value={filtroDefensivoRival}
                                class="w-full bg-[#111a22] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#00ff66]"
                            >
                                <option value="Todos">Todos los estilos</option>
                                {#each estilosDefensivos as estilo}
                                    <option value={estilo}>{formatoEstilo(estilo)}</option>
                                {/each}
                            </select>
                            </div>

                            <div>
                                <label class="text-xs text-gray-500 block mb-2">
                                    Estilo ofensivo
                                </label>

                                <select
                                bind:value={filtroOfensivoRival}
                                class="w-full bg-[#111a22] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#00ff66]"
                            >
                                <option value="Todos">Todos los estilos</option>
                                {#each estilosOfensivos as estilo}
                                    <option value={estilo}>{formatoEstilo(estilo)}</option>
                                {/each}
                                </select>
                            </div>

                        </div>

                        <p class="text-xs text-gray-500 mt-3">
                            Encuentros que cumplen los filtros:
                            <strong class="text-[#00ff66]">
                                {partidosPorRival.length}
                            </strong>
                        </p>
                    </section>

                    <!-- RESULTADOS -->
                    <section>
                        <h3 class="text-white font-black text-sm mb-4">
                            RENDIMIENTO DEL EQUIPO
                        </h3>

                        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">

                            <div class="bg-[#111a22] border border-white/5 rounded-xl p-4">
                                <span class="text-xs text-gray-500">Encuentros</span>
                                <p class="text-3xl font-black text-white mt-2">
                                    {rendimientoRival.total}
                                </p>
                            </div>

                            <div class="bg-[#111a22] border border-white/5 rounded-xl p-4">
                                <span class="text-xs text-gray-500">Victorias</span>
                                <p class="text-3xl font-black text-[#00ff66] mt-2">
                                    {rendimientoRival.victorias}
                                </p>
                                <span class="text-xs text-gray-500">
                                    {rendimientoRival.porcentajeVictorias.toFixed(1)}%
                                </span>
                            </div>

                            <div class="bg-[#111a22] border border-white/5 rounded-xl p-4">
                                <span class="text-xs text-gray-500">Empates</span>
                                <p class="text-3xl font-black text-yellow-400 mt-2">
                                    {rendimientoRival.empates}
                                </p>
                                <span class="text-xs text-gray-500">
                                    {rendimientoRival.porcentajeEmpates.toFixed(1)}%
                                </span>
                            </div>

                            <div class="bg-[#111a22] border border-white/5 rounded-xl p-4">
                                <span class="text-xs text-gray-500">Derrotas</span>
                                <p class="text-3xl font-black text-red-400 mt-2">
                                    {rendimientoRival.derrotas}
                                </p>
                                <span class="text-xs text-gray-500">
                                    {rendimientoRival.porcentajeDerrotas.toFixed(1)}%
                                </span>
                            </div>

                        </div>
                    </section>

                    <!-- PROMEDIOS -->
                    <section>
                        <h3 class="text-white font-black text-sm mb-4">
                            PROMEDIOS POR ENCUENTRO
                        </h3>

                        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">

                            <div class="bg-[#111a22] rounded-xl p-4 border border-white/5">
                                <span class="text-xs text-gray-500">Goles a favor</span>
                                <p class="text-2xl font-black text-[#00ff66] mt-2">
                                    {promediosRival.golesFavor.toFixed(2)}
                                </p>
                            </div>

                            <div class="bg-[#111a22] rounded-xl p-4 border border-white/5">
                                <span class="text-xs text-gray-500">Goles en contra</span>
                                <p class="text-2xl font-black text-red-400 mt-2">
                                    {promediosRival.golesContra.toFixed(2)}
                                </p>
                            </div>

                            <div class="bg-[#111a22] rounded-xl p-4 border border-white/5">
                                <span class="text-xs text-gray-500">Córners generados</span>
                                <p class="text-2xl font-black text-white mt-2">
                                    {promediosRival.cornersFavor.toFixed(2)}
                                </p>
                            </div>

                            <div class="bg-[#111a22] rounded-xl p-4 border border-white/5">
                                <span class="text-xs text-gray-500">Córners concedidos</span>
                                <p class="text-2xl font-black text-white mt-2">
                                    {promediosRival.cornersContra.toFixed(2)}
                                </p>
                            </div>

                        </div>
                    </section>

                    <!-- GRÁFICO DE RENDIMIENTO -->
                    <section class="bg-[#111a22] rounded-2xl border border-white/5 p-5">

                        <h3 class="text-white font-black text-sm mb-5">
                            DISTRIBUCIÓN DE RESULTADOS
                        </h3>

                        <div class="space-y-5">

                            <div>
                                <div class="flex justify-between text-xs mb-2">
                                    <span class="text-[#00ff66]">Victorias</span>
                                    <span class="text-white font-bold">
                                        {rendimientoRival.porcentajeVictorias.toFixed(1)}%
                                    </span>
                                </div>
                                <div class="h-3 bg-[#0b1117] rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-[#00ff66] rounded-full transition-all duration-500"
                                        style={`width: ${rendimientoRival.porcentajeVictorias}%`}
                                    ></div>
                                </div>
                            </div>

                            <div>
                                <div class="flex justify-between text-xs mb-2">
                                    <span class="text-yellow-400">Empates</span>
                                    <span class="text-white font-bold">
                                        {rendimientoRival.porcentajeEmpates.toFixed(1)}%
                                    </span>
                                </div>
                                <div class="h-3 bg-[#0b1117] rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-yellow-400 rounded-full transition-all duration-500"
                                        style={`width: ${rendimientoRival.porcentajeEmpates}%`}
                                    ></div>
                                </div>
                            </div>

                            <div>
                                <div class="flex justify-between text-xs mb-2">
                                    <span class="text-red-400">Derrotas</span>
                                    <span class="text-white font-bold">
                                        {rendimientoRival.porcentajeDerrotas.toFixed(1)}%
                                    </span>
                                </div>
                                <div class="h-3 bg-[#0b1117] rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-red-500 rounded-full transition-all duration-500"
                                        style={`width: ${rendimientoRival.porcentajeDerrotas}%`}
                                    ></div>
                                </div>
                            </div>

                        </div>
                    </section>

                    {#if partidosPorRival.length === 0}
                        <div class="text-center py-10 border border-white/10 rounded-xl">
                            <p class="text-gray-400 font-bold">
                                No hay encuentros con estos filtros.
                            </p>
                            <p class="text-gray-600 text-xs mt-2">
                                Prueba con otros perfiles de rival.
                            </p>
                        </div>
                    {/if}

                </div>

                <!-- PIE -->
                <div class="border-t border-white/10 p-4 text-center">
                    <span class="text-[10px] text-gray-600 font-bold tracking-widest">
                        PREDICTPRO ADVANCED ANALYTICS
                    </span>
                </div>

            </div>
        </div>
    {/if}
    
</section>
