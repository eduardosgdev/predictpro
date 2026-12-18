
<script>
    // @ts-nocheck
    import "#lib/styles/pronostico.css";
    import playerstatsAxios from "../../conexiones/playerStatsAxios.js";
    import matchTeam from "../../conexiones/matchAxios.js";
    import playerTeam from "../../conexiones/playerAxios.js";
    import NavBar from "../../components/navBar.svelte"
    import {
    normalizarHistorial,
    analizarContraCincoEstrellas,
    analizarComportamientoPorEstilo,
    analizarEnfrentamiento,
    analizarJugadorContraEstiloDefensivo,
    analizarJugadorContraPuntuacionRival
} from "#lib/utils/analisisEquipos.js";
import { onMount } from "svelte";
    import { goto } from "$app/navigation";

    let mostrarModal = $state(false);
    let sesionActiva = $state(false);
    let accesoPermitido = $state(false);
    let escudoLocal = "";
let escudoVisitante = "";
    onMount(() => {

const token = localStorage.getItem("token");

// 1. Comprobar existencia del token
if (!token) {
    mostrarModal = true;
    return;
}

try {

    // 2. Decodificar JWT
    const payload = JSON.parse(
        atob(
            token.split(".")[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/")
        )
    );

    // 3. Comprobar caducidad
    if (!payload.exp || payload.exp * 1000 < Date.now()) {

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        mostrarModal = true;
        return;
    }

    // 4. Comprobar estado de cuenta
    if (payload.estado !== "activo") {
        mostrarModal = true;
        return;
    }

    // 5. Comprobar rol
    if (!["adminconstantinopla", "user"].includes(payload.rol)) {
        mostrarModal = true;
        return;
    }
    
    // 6. Acceso permitido
    sesionActiva = true;
    accesoPermitido = true;

} catch (error) {

    // Token inválido
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    mostrarModal = true;
}
});


    const enlaces = [
        { nombre: "Inicio", ruta: "/" }
    ];

    // CONTROL DE ACCESO A PREDICTS
    function cerrarModal() {
        mostrarModal = false;
    }

    // IR AL LOGIN
    function irLogin() {
        mostrarModal = false;
        goto("/auth");
    }
    let { data } = $props();
    let pronostico = $state(null);
    let prediccionesJugadores = $state([]);
    // ==========================================
    // 1. EQUIPOS RECIBIDOS DESDE +page.js
    // ==========================================
    let equipoLocalCompleto = $derived(
    equipos.find(e => String(e._id) === String(equipoLocal))
        );

        let equipoVisitanteCompleto = $derived(
            equipos.find(e => String(e._id) === String(equipoVisitante))
);
    let equipos = $derived(data.teams ?? []);
    
    // ==========================================
    // 2. SELECCIÓN DE EQUIPOS
    // ==========================================
    
    let equipoLocal = $state("");
    let equipoVisitante = $state("");
    
    // ==========================================
    // 3. FILTROS INDEPENDIENTES POR PAÍS
    // ==========================================
    
    let filtroPaisLocal = $state("Todos");
    let filtroPaisVisitante = $state("Todos");
    
    let busquedaLocal = $state("");
    let busquedaVisitante = $state("");
    
    // ==========================================
    // 4. LISTA DE PAÍSES
    // ==========================================
    
    let paises = $derived([
        "Todos",
        ...new Set(
            equipos
                .map(team => team.pais)
                .filter(Boolean)
                .sort()
        )
    ]);
    
    // ==========================================
    // 5. FILTRAR EQUIPOS LOCALES
    // ==========================================
    
    let equiposLocalFiltrados = $derived(
        equipos.filter(team => {
            const coincidePais =
                filtroPaisLocal === "Todos" ||
                team.pais === filtroPaisLocal;
    
            const coincideNombre =
                team.nombre.toLowerCase().includes(
                    busquedaLocal.toLowerCase()
                );
    
            const noEsVisitante =
                String(team._id) !== String(equipoVisitante);
    
            return coincidePais && coincideNombre && noEsVisitante;
        })
    );
    
    // ==========================================
    // 6. FILTRAR EQUIPOS VISITANTES
    // ==========================================
    
    let equiposVisitanteFiltrados = $derived(
        equipos.filter(team => {
            const coincidePais =
                filtroPaisVisitante === "Todos" ||
                team.pais === filtroPaisVisitante;
    
            const coincideNombre =
                team.nombre.toLowerCase().includes(
                    busquedaVisitante.toLowerCase()
                );
    
            const noEsLocal =
                String(team._id) !== String(equipoLocal);
    
            return coincidePais && coincideNombre && noEsLocal;
        })
    );
    
    // ==========================================
    // 7. EQUIPOS SELECCIONADOS
    // ==========================================
    
    let equipoLocalSeleccionado = $derived(
        equipos.find(team => String(team._id) === String(equipoLocal))
    );
    
    let equipoVisitanteSeleccionado = $derived(
        equipos.find(team => String(team._id) === String(equipoVisitante))
    );
    
    // ==========================================
    // 8. CAMBIAR FILTROS DE PAÍS
    // ==========================================
    
    function cambiarPaisLocal(event) {
        filtroPaisLocal = event.currentTarget.value;
        equipoLocal = "";
    }
    
    function cambiarPaisVisitante(event) {
        filtroPaisVisitante = event.currentTarget.value;
        equipoVisitante = "";
    }
    
    // ==========================================
    // 9. HISTORIALES DE PARTIDOS
    // ==========================================
    
    let historialLocal = $state([]);
    let historialVisitante = $state([]);
    
    // ==========================================
    // 10. JUGADORES
    // ==========================================
    
    let jugadoresLocal = $state([]);
    let jugadoresVisitante = $state([]);
    
    // ==========================================
    // 11. RESULTADOS DE LOS ANÁLISIS
    // ==========================================
    
    let historialNormalizadoLocal = $state([]);
    let historialNormalizadoVisitante = $state([]);
    
    let analisisLocal = $state(null);
    let analisisVisitante = $state(null);
    
    let estilosLocal = $state([]);
    let estilosVisitante = $state([]);
    
    let cincoEstrellasLocal = $state(null);
    let cincoEstrellasVisitante = $state(null);
    // ==========================================
    // 12. ESTADO DE CARGA
    // ==========================================
    
    let cargandoAnalisis = $state(false);
    let progresoCarga = $state(0);
    let errorAnalisis = $state("");
    
    // ==========================================
    // 13. OBTENER DATOS DE LA COMPARATIVA
    // ==========================================
        function formatoEstilo(valor) {
        if (!valor) return "Sin especificar";

        return valor
            .replaceAll("_", " ")
            .replace(/\b\w/g, letra => letra.toUpperCase());
    }

        function resumenEstadisticas(grupo) {

            if (!grupo || grupo.total === 0) {
                return "Sin datos suficientes";
            }

            const { resultados, goles, corners } = grupo;

            return [
                `PJ: ${grupo.total}`,
                `V-E-D: ${resultados.victorias}-${resultados.empates}-${resultados.derrotas}`,
                `Goles F/C: ${goles.promedioFavor.toFixed(2)} / ${goles.promedioContra.toFixed(2)}`,
                `Córners F/C: ${corners.promedioFavor.toFixed(2)} / ${corners.promedioContra.toFixed(2)}`,
                `% Victorias: ${grupo.porcentajeVictorias.toFixed(1)}%`
            ].join(" · ");
        }

        function obtenerEstilosEquipo(historial) {
            const partido = historial?.[0];

            if (!partido) return null;

            return {
                ofensivo: partido.estiloOfensivoPropio,
                defensivo: partido.estiloDefensivoPropio
            };
        }

    
   
async function obtenerDatosComparativa() {
const intervaloCarga = setInterval(() => {
        progresoCarga = Math.min(progresoCarga + 100 / 30, 100);
    }, 100);
    errorAnalisis = "";
if (!equipoLocal || !equipoVisitante) {
    errorAnalisis = "Selecciona los dos equipos.";
    return;
}

if (equipoLocal === equipoVisitante) {
    errorAnalisis = "No puedes seleccionar el mismo equipo.";
    return;
}

try {

    cargandoAnalisis = true;
    progresoCarga = 0;

    

    // ==========================================
    // LIMPIAR INFORMACIÓN ANTERIOR
    // ==========================================

    historialLocal = [];
    historialVisitante = [];

    jugadoresLocal = [];
    jugadoresVisitante = [];

    historialNormalizadoLocal = [];
    historialNormalizadoVisitante = [];

    analisisLocal = null;
    analisisVisitante = null;

    cincoEstrellasLocal = null;
    cincoEstrellasVisitante = null;

    estilosLocal = [];
    estilosVisitante = [];

    pronostico = null;

    // ==========================================
    // PETICIONES AL BACKEND
    // ==========================================

    const [
        partidosLocal,
        partidosVisitante,
        jugadoresEquipoLocal,
        jugadoresEquipoVisitante
    ] = await Promise.all([
        

        matchTeam.get(`/teammatch/${equipoLocal}`),
        matchTeam.get(`/teammatch/${equipoVisitante}`),
        
        playerTeam.get(`/${equipoLocal}`),
        playerTeam.get(`/${equipoVisitante}`)

    ]);
    
    // ==========================================
    // RECUPERAR HISTORIALES
    // ==========================================

    historialLocal = Array.isArray(partidosLocal.data)
        ? partidosLocal.data
        : [];

    historialVisitante = Array.isArray(partidosVisitante.data)
        ? partidosVisitante.data
        : [];


    // ==========================================
    // RECUPERAR JUGADORES
    // ==========================================

    jugadoresLocal =
        jugadoresEquipoLocal.data.players ?? [];

    jugadoresVisitante =
        jugadoresEquipoVisitante.data.players ?? [];

    // ==========================================
    // NORMALIZAR HISTORIAL LOCAL
    // ==========================================


        const idsPartidos = [
        ...historialLocal,
        ...historialVisitante
    ].map(partido => partido._id);

    const idsJugadores = [
        ...jugadoresLocal,
        ...jugadoresVisitante
    ].map(jugador => jugador._id);

        historialNormalizadoLocal = normalizarHistorial(
            historialLocal,
            equipoLocal
        );
    
        const partidosUnicos = [...new Set(idsPartidos.map(String))];
        const jugadoresUnicos = [...new Set(idsJugadores.map(String))];

    // ==========================================
    // NORMALIZAR HISTORIAL VISITANTE
    // ==========================================

    historialNormalizadoVisitante = normalizarHistorial(
        historialVisitante,
        equipoVisitante
    );

    // ==========================================
    // ANALIZAR COMPORTAMIENTO POR ESTILOS
    // ==========================================

    analisisLocal = analizarComportamientoPorEstilo(
        historialNormalizadoLocal
    );

    analisisVisitante = analizarComportamientoPorEstilo(
        historialNormalizadoVisitante
    );

    // ==========================================
    // ANALIZAR CONTRA EQUIPOS DE 5 ESTRELLAS
    // ==========================================

    cincoEstrellasLocal = analizarContraCincoEstrellas(
        historialNormalizadoLocal
    );

    cincoEstrellasVisitante = analizarContraCincoEstrellas(
        historialNormalizadoVisitante
    );
    
    // ==========================================
    // OBTENER ESTILOS PROPIOS DE CADA EQUIPO
    // ==========================================

    const estilosLocalPartido = obtenerEstilosEquipo(
        historialNormalizadoLocal
    );

    const estilosVisitantePartido = obtenerEstilosEquipo(
        historialNormalizadoVisitante
    );

    const responseStats = await playerstatsAxios.post(
    "/comparativa",
    {
        matches: partidosUnicos,
        players: jugadoresUnicos
    }
);

const estadisticasJugadores = responseStats.data.estadisticas;


// 3. Comprobar que tenemos los estilos y puntuaciones
if (
    estilosLocalPartido?.defensivo &&
    estilosVisitantePartido?.defensivo &&
    equipoLocalSeleccionado?.puntuacion != null &&
    equipoVisitanteSeleccionado?.puntuacion != null
) {

    const estiloDefensivoLocal = estilosLocalPartido.defensivo;
    const estiloDefensivoVisitante = estilosVisitantePartido.defensivo;

    const puntuacionLocal = Number(equipoLocalSeleccionado.puntuacion);
    const puntuacionVisitante = Number(equipoVisitanteSeleccionado.puntuacion);
   


    // 4. PREDICCIONES INDIVIDUALES
    prediccionesJugadores = estadisticasJugadores.reduce((resultado, registro) => {

        const jugador = registro.player;

        if (!jugador?._id) return resultado;

        const jugadorId = String(jugador._id);

        if (resultado.some(p => p.jugadorId === jugadorId)) {
            return resultado;
        }

        const equipoJugador = String(
            jugador.equipo?._id ?? jugador.equipo
        );

        let estiloRival;
        let puntuacionRival;

        // Jugador del equipo local
        if (equipoJugador === String(equipoLocal)) {

            estiloRival = estiloDefensivoVisitante;
            puntuacionRival = puntuacionVisitante;

        // Jugador del equipo visitante
        } else if (equipoJugador === String(equipoVisitante)) {

            estiloRival = estiloDefensivoLocal;
            puntuacionRival = puntuacionLocal;

        } else {
            return resultado;
        }


        // 5. ANÁLISIS POR ESTILO DEFENSIVO
        const analisisEstilo = analizarJugadorContraEstiloDefensivo(
            jugadorId,
            estadisticasJugadores,
            estiloRival
        );


        // 6. ANÁLISIS POR PUNTUACIÓN DEL RIVAL
        const analisisPuntuacion = analizarJugadorContraPuntuacionRival(
            jugadorId,
            estadisticasJugadores,
            puntuacionRival
        );


        // 7. GUARDAR RESULTADOS
        resultado.push({
            nombre: jugador.nombre,
            apellidos: jugador.apellidos,
            posicion: jugador.posicion,
            jugadorId,
            equipoId: equipoJugador,
            

            // Se mantiene el análisis anterior
            ...analisisEstilo,

            // Se añade el nuevo análisis
            analisisPorPuntuacion: analisisPuntuacion
        });

        return resultado;

    }, []);


} else {

    prediccionesJugadores = [];

    console.error("No se pudieron obtener los estilos defensivos o las puntuaciones");
}

   // ==========================================
// GENERAR PRONÓSTICO DEL ENFRENTAMIENTO
// ==========================================

if (
    estilosLocalPartido?.ofensivo &&
    estilosLocalPartido?.defensivo &&
    estilosVisitantePartido?.ofensivo &&
    estilosVisitantePartido?.defensivo &&
    equipoLocalSeleccionado?.puntuacion != null &&
    equipoVisitanteSeleccionado?.puntuacion != null
) {

    pronostico = analizarEnfrentamiento(
        historialNormalizadoLocal,
        historialNormalizadoVisitante,
        estilosLocalPartido,
        estilosVisitantePartido,
        Number(equipoLocalSeleccionado.puntuacion),
        Number(equipoVisitanteSeleccionado.puntuacion)
    );

} else {

    pronostico = null;

    console.error("Faltan datos para el análisis:", {
        local: equipoLocalSeleccionado,
        visitante: equipoVisitanteSeleccionado,
        estilosLocal: estilosLocalPartido,
        estilosVisitante: estilosVisitantePartido
    });
}

} catch (error) {

    console.error(
        "Error al obtener los datos:",
        error.response?.data || error.message
    );

    errorAnalisis = "No se pudieron obtener los datos de los equipos.";

} finally {

    
    clearInterval(intervaloCarga);

    progresoCarga = 100;

    await new Promise(resolve => setTimeout(resolve, 300));

    cargandoAnalisis = false;
    progresoCarga = 0

}
}
function porcentaje(valor) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) {
        return 0;
    }

    const numero = Number(valor);
    return Math.max(0, Math.min(100, numero <= 1 ? numero * 100 : numero));
}

function formatoPorcentaje(valor) {
    return `${porcentaje(valor).toFixed(1)}%`;
}

function formatoNumero(valor) {
    const numero = Number(valor ?? 0);
    return Number.isFinite(numero) ? numero.toFixed(2) : "0.00";
}

</script>

<NavBar />
<section class="min-h-screen bg-[#0b1117] text-white p-6">

    <!-- CABECERA -->
    <div class="max-w-6xl mx-auto mb-10">

        <span class="text-[#00ff66] text-xs font-bold tracking-[3px]">
            PREDICTPRO / MOTOR DE ANÁLISIS
        </span>

        <h1 class="text-3xl md:text-4xl font-black mt-3">
            Centro de predicciones
        </h1>

        <p class="text-gray-500 text-sm mt-2">
            Selecciona dos equipos para comenzar el análisis estadístico.
        </p>

    </div>

    <!-- SELECTORES -->
    <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">

        <!-- EQUIPO LOCAL -->
        <div class="bg-[#111a22] border border-white/10 rounded-2xl p-6">

            <div class="flex items-center justify-between mb-6">
                <div>
                    <span class="text-[#00ff66] text-[10px] font-bold tracking-widest">
                        EQUIPO 01
                    </span>
                    <h2 class="text-xl font-black mt-1">Equipo local</h2>
                </div>

                <span class="text-2xl">🏟️</span>
            </div>

            <!-- FILTRO PAÍS -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                FILTRAR POR PAÍS
            </label>

            <select
                value={filtroPaisLocal}
                onchange={cambiarPaisLocal}
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#00ff66] mb-4"
            >
                {#each paises as pais}
                    <option value={pais}>{pais}</option>
                {/each}
            </select>

            <!-- BUSCADOR -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                BUSCAR EQUIPO
            </label>

            <input
                type="text"
                bind:value={busquedaLocal}
                placeholder="Escribe el nombre del equipo..."
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#00ff66] mb-4"
            />

            <!-- SELECTOR DE EQUIPOS -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                SELECCIONAR EQUIPO
            </label>

            <select
                bind:value={equipoLocal}
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#00ff66]"
            >
                <option value="">Seleccionar equipo local</option>

                {#each equiposLocalFiltrados as team (team._id)}
                    <option
                        value={team._id}
                        disabled={String(team._id) === String(equipoVisitante)}
                    >
                        {team.nombre} · {team.pais}
                    </option>
                {/each}
            </select>

            <!-- TARJETA DEL EQUIPO SELECCIONADO -->
            {#if equipoLocalSeleccionado}
                <div class="mt-6 bg-[#0b1117] border border-[#00ff66]/30 rounded-xl p-5 flex items-center gap-4">

                    <img
                        src={equipoLocalSeleccionado.escudo}
                        alt={equipoLocalSeleccionado.nombre}
                        class="w-16 h-16 object-contain"
                    />

                    <div class="flex-1 min-w-0">
                        <span class="text-[10px] text-[#00ff66] font-bold tracking-widest">
                            LOCAL SELECCIONADO
                        </span>

                        <h3 class="font-black text-lg truncate mt-1">
                            {equipoLocalSeleccionado.nombre}
                        </h3>

                        <p class="text-xs text-gray-500">
                            {equipoLocalSeleccionado.pais}
                        </p>

                        <div class="text-yellow-400 text-sm mt-1">
                            {"★".repeat(Math.max(0, Math.min(5, Number(equipoLocalSeleccionado.puntuacion) || 0)))}
                        </div>
                    </div>
                </div>
            {:else}
                <div class="mt-6 bg-[#0b1117] border border-dashed border-white/10 rounded-xl p-8 text-center">
                    <span class="text-3xl">⚽</span>
                    <p class="text-gray-500 text-xs mt-3">
                        Selecciona el equipo que jugará como local.
                    </p>
                </div>
            {/if}

        </div>


        <!-- EQUIPO VISITANTE -->
        <div class="bg-[#111a22] border border-white/10 rounded-2xl p-6">

            <div class="flex items-center justify-between mb-6">
                <div>
                    <span class="text-blue-400 text-[10px] font-bold tracking-widest">
                        EQUIPO 02
                    </span>
                    <h2 class="text-xl font-black mt-1">Equipo visitante</h2>
                </div>

                <span class="text-2xl">✈️</span>
            </div>

            <!-- FILTRO PAÍS -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                FILTRAR POR PAÍS
            </label>

            <select
                value={filtroPaisVisitante}
                onchange={cambiarPaisVisitante}
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-blue-400 mb-4"
            >
                {#each paises as pais}
                    <option value={pais}>{pais}</option>
                {/each}
            </select>

            <!-- BUSCADOR -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                BUSCAR EQUIPO
            </label>

            <input
                type="text"
                bind:value={busquedaVisitante}
                placeholder="Escribe el nombre del equipo..."
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-blue-400 mb-4"
            />

            <!-- SELECTOR DE EQUIPOS -->
            <label class="block text-xs text-gray-400 font-bold mb-2">
                SELECCIONAR EQUIPO
            </label>

            <select
                bind:value={equipoVisitante}
                class="w-full bg-[#0b1117] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-blue-400"
            >
                <option value="">Seleccionar equipo visitante</option>

                {#each equiposVisitanteFiltrados as team (team._id)}
                    <option
                        value={team._id}
                        disabled={String(team._id) === String(equipoLocal)}
                    >
                        {team.nombre} · {team.pais}
                    </option>
                {/each}
            </select>

            <!-- TARJETA DEL EQUIPO SELECCIONADO -->
            {#if equipoVisitanteSeleccionado}
                <div class="mt-6 bg-[#0b1117] border border-blue-400/30 rounded-xl p-5 flex items-center gap-4">

                    <img
                        src={equipoVisitanteSeleccionado.escudo}
                        alt={equipoVisitanteSeleccionado.nombre}
                        class="w-16 h-16 object-contain"
                    />

                    <div class="flex-1 min-w-0">
                        <span class="text-[10px] text-blue-400 font-bold tracking-widest">
                            VISITANTE SELECCIONADO
                        </span>

                        <h3 class="font-black text-lg truncate mt-1">
                            {equipoVisitanteSeleccionado.nombre}
                        </h3>

                        <p class="text-xs text-gray-500">
                            {equipoVisitanteSeleccionado.pais}
                        </p>

                        <div class="text-yellow-400 text-sm mt-1">
                            {"★".repeat(Math.max(0, Math.min(5, Number(equipoVisitanteSeleccionado.puntuacion) || 0)))}
                        </div>
                    </div>
                </div>
            {:else}
                <div class="mt-6 bg-[#0b1117] border border-dashed border-white/10 rounded-xl p-8 text-center">
                    <span class="text-3xl">⚽</span>
                    <p class="text-gray-500 text-xs mt-3">
                        Selecciona el equipo que jugará como visitante.
                    </p>
                </div>
            {/if}

        </div>

    </div>

    <!-- BOTÓN DE ANÁLISIS -->
    <div class="max-w-6xl mx-auto mt-8">

        <button
            onclick={obtenerDatosComparativa}
            disabled={!equipoLocal || !equipoVisitante || equipoLocal === equipoVisitante || cargandoAnalisis}
            class="w-full py-4 rounded-xl font-black text-sm tracking-widest transition duration-300 disabled:opacity-30 disabled:cursor-not-allowed bg-[#00ff66] text-[#0b1117] hover:bg-[#00e65c]"
        >
            {#if cargandoAnalisis}
                ANALIZANDO EQUIPOS...
            {:else}
                GENERAR PREDICCIÓN ↗
            {/if}
        </button>

    </div>
    
{#if pronostico?.disponible}
<section class="pronostico-panel">

    <!-- CABECERA -->
    <div class="pronostico-header">
        <div>
            <span class="pronostico-etiqueta">
                PREDICTPRO · ANÁLISIS
            </span>

            <h2>Pronóstico del encuentro</h2>

            <p>
                Probabilidades y estimaciones basadas en el historial
                de ambos equipos y su comportamiento frente a rivales similares.
            </p>
        </div>

        <div class="estado-pronostico">
            <span></span>
            Análisis disponible
        </div>
    </div>

    <!-- EQUIPOS -->
    <div class="pronostico-muestras grid grid-cols-2 gap-4">

        <div class="muestra-equipo local flex flex-col items-center gap-2">
            <span class="text-xl text-gray-400 font-semibold">
                Local
            </span>

            <img
                src={equipoLocalSeleccionado.escudo}
                alt="Escudo equipo local"
                class="w-14 h-14 object-contain drop-shadow-lg"
            />
        </div>

        <div class="muestra-equipo visitante flex flex-col items-center gap-2">
            <span class="text-xl text-gray-400 font-semibold">
                Visitante
            </span>

            <img
                src={equipoVisitanteSeleccionado.escudo}
                alt="Escudo equipo visitante"
                class="w-14 h-14 object-contain drop-shadow-lg"
            />
        </div>

    </div>

    <!-- PROBABILIDADES 1X2 -->
    <div class="pronostico-card">
        <h3>⚽ Probabilidades del resultado</h3>

        <div class="resultado-probabilidades">

            <div class="probabilidad-item">
                <div class="probabilidad-info">
                    <span>Victoria local</span>
                    <strong>
                        {formatoPorcentaje(pronostico.probabilidades.victoriaLocal)}
                    </strong>
                </div>

                <div class="barra-fondo">
                    <div
                        class="barra-progreso barra-local"
                        style={`width: ${porcentaje(pronostico.probabilidades.victoriaLocal)}%`}
                    ></div>
                </div>
            </div>

            <div class="probabilidad-item">
                <div class="probabilidad-info">
                    <span>Empate</span>
                    <strong>
                        {formatoPorcentaje(pronostico.probabilidades.empate)}
                    </strong>
                </div>

                <div class="barra-fondo">
                    <div
                        class="barra-progreso barra-empate"
                        style={`width: ${porcentaje(pronostico.probabilidades.empate)}%`}
                    ></div>
                </div>
            </div>

            <div class="probabilidad-item">
                <div class="probabilidad-info">
                    <span>Victoria visitante</span>
                    <strong>
                        {formatoPorcentaje(pronostico.probabilidades.victoriaVisitante)}
                    </strong>
                </div>

                <div class="barra-fondo">
                    <div
                        class="barra-progreso barra-visitante"
                        style={`width: ${porcentaje(pronostico.probabilidades.victoriaVisitante)}%`}
                    ></div>
                </div>
            </div>

        </div>
    </div>

    <!-- PROYECCIÓN DE GOLES -->
    <div class="pronostico-card">
        <h3>⚽ Proyección estadística de goles</h3>

        <div class="comparativa-valores">

            <div class="valor-equipo">
                <span>Local</span>
                <strong class="texto-local">
                    {formatoNumero(pronostico.goles.local)}
                </strong>
            </div>

            <div class="valor-total">
                <span>Total estimado</span>
                <strong>
                    {formatoNumero(pronostico.goles.total)}
                </strong>
            </div>

            <div class="valor-equipo">
                <span>Visitante</span>
                <strong class="texto-visitante">
                    {formatoNumero(pronostico.goles.visitante)}
                </strong>
            </div>

        </div>
    </div>

<div class="pronostico-card">
    <h3>⭐ Proyección de goles según nivel del rival</h3>

    <div class="comparativa-valores">

        <div class="valor-equipo">
            <span>Local</span>
            <strong class="texto-local">
                {formatoNumero(pronostico.golesPorPuntuacion.local)}
            </strong>
            <small>
                Contra rivales de {pronostico.golesPorPuntuacion.puntuacionRivalLocal} ⭐
            </small>
        </div>

        <div class="valor-total">
            <span>Total estimado</span>
            <strong>
                {formatoNumero(pronostico.golesPorPuntuacion.total)}
            </strong>
        </div>

        <div class="valor-equipo">
            <span>Visitante</span>
            <strong class="texto-visitante">
                {formatoNumero(pronostico.golesPorPuntuacion.visitante)}
            </strong>
            <small>
                Contra rivales de {pronostico.golesPorPuntuacion.puntuacionRivalVisitante} ⭐
            </small>
        </div>

    </div>

    <div class="mt-4 text-sm text-gray-400">
        <p>
            Muestra local:
            {pronostico.golesPorPuntuacion.muestra.local} partidos
        </p>
        <p>
            Muestra visitante:
            {pronostico.golesPorPuntuacion.muestra.visitante} partidos
        </p>
    </div>
</div>


    <!-- PROBABILIDADES DE GOLES -->
    <div class="pronostico-card">
        <h3>📊 Probabilidades de goles</h3>

        <div class="mercados-grid">

            <div class="mercado-item">
                <span>Más de 1.5 goles</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.masDe15Goles)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Más de 2.5 goles</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.masDe25Goles)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Más de 3.5 goles</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.masDe35Goles)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Ambos equipos marcan · Sí</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.ambosMarcan)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Ambos equipos marcan · No</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.ambosNoMarcan)}
                </strong>
            </div>

        </div>
    </div>

    <!-- PROYECCIÓN DE CÓRNERS -->
    <div class="pronostico-card">
        <h3>🚩 Proyección estadística de córners</h3>

        <div class="comparativa-valores">

            <div class="valor-equipo">
                <span>Local</span>
                <strong class="texto-local">
                    {formatoNumero(pronostico.corners.local)}
                </strong>
            </div>

            <div class="valor-total">
                <span>Total estimado</span>
                <strong>
                    {formatoNumero(pronostico.corners.total)}
                </strong>
            </div>

            <div class="valor-equipo">
                <span>Visitante</span>
                <strong class="texto-visitante">
                    {formatoNumero(pronostico.corners.visitante)}
                </strong>
            </div>

        </div>
    </div>
    <!-- PROYECCIÓN DE CÓRNERS POR PUNTUACIÓN -->
<div class="pronostico-card">
    <h3>🚩 Proyección de córners según nivel del rival</h3>

    <div class="comparativa-valores">

        <div class="valor-equipo">
            <span>Local</span>
            <strong class="texto-local">
                {formatoNumero(pronostico.cornersPorPuntuacion.local)}
            </strong>
        </div>

        <div class="valor-total">
            <span>Total estimado</span>
            <strong>
                {formatoNumero(pronostico.cornersPorPuntuacion.total)}
            </strong>
        </div>

        <div class="valor-equipo">
            <span>Visitante</span>
            <strong class="texto-visitante">
                {formatoNumero(pronostico.cornersPorPuntuacion.visitante)}
            </strong>
        </div>

    </div>
</div>

<!-- PROBABILIDADES DE CÓRNERS POR PUNTUACIÓN -->
<div class="pronostico-card">
    <h3>📊 Probabilidades de córners según nivel del rival</h3>

    <div class="mercados-grid">

        <div class="mercado-item">
            <span>Más de 7.5 córners</span>
            <strong>
                {formatoPorcentaje(pronostico.mercados.cornersPorPuntuacion.masDe75)}
            </strong>
        </div>

        <div class="mercado-item">
            <span>Más de 8.5 córners</span>
            <strong>
                {formatoPorcentaje(pronostico.mercados.cornersPorPuntuacion.masDe85)}
            </strong>
        </div>

        <div class="mercado-item">
            <span>Más de 9.5 córners</span>
            <strong>
                {formatoPorcentaje(pronostico.mercados.cornersPorPuntuacion.masDe95)}
            </strong>
        </div>

        <div class="mercado-item">
            <span>Más de 10.5 córners</span>
            <strong>
                {formatoPorcentaje(pronostico.mercados.cornersPorPuntuacion.masDe105)}
            </strong>
        </div>

    </div>
</div>
    <!-- PROBABILIDADES DE CÓRNERS -->
    <div class="pronostico-card">
        <h3>📊 Probabilidades de córners</h3>

        <div class="mercados-grid">

            <div class="mercado-item">
                <span>Más de 7.5 córners</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.corners.masDe75)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Más de 8.5 córners</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.corners.masDe85)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Más de 9.5 córners</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.corners.masDe95)}
                </strong>
            </div>

            <div class="mercado-item">
                <span>Más de 10.5 córners</span>
                <strong>
                    {formatoPorcentaje(pronostico.mercados.corners.masDe105)}
                </strong>
            </div>

        </div>
    </div>

    <!-- NOTA FINAL -->
    <p class="pronostico-nota font-bold">
        Las probabilidades son estimaciones estadísticas basadas
        en el historial disponible. No garantizan el resultado del encuentro.
    </p>

</section>
{/if}

    {#if prediccionesJugadores.length > 0}
    <section class="max-w-7xl mx-auto mt-16 space-y-8">

        <div class="text-center space-y-2">
            <h2 class="text-3xl font-black text-white">
                Predicción individual de jugadores
            </h2>
            <p class="text-gray-400">
                Probabilidades según el estilo defensivo del rival
            </p>
        </div>

        <div class="grid grid-cols-1  gap-6">

            {#each prediccionesJugadores as jugador (jugador.jugadorId)}

                <article class="bg-[#111a22] border border-white/10 rounded-2xl p-6 space-y-5
                    {jugador.equipoId === String(equipoLocal)
                        ? 'border-l-4 border-l-[#00ff66]'
                        : 'border-l-4 border-l-blue-500'}">

                    <!-- CABECERA -->
                    <div class="flex justify-between items-start gap-3">

                        
                            <div class="flex flex-col">
                                <h3 class="text-xl font-bold text-white">
                                        {jugador.nombre} <span class="font-bold text-white">{jugador.apellidos}</span>
                                        
                                    </h3>
                                    <p class="text-blue-500 font-bold">{jugador.posicion}</p>
                            </div>
                            

                            <p class="text-ml text-white font-bold mt-1">
                                Defensa rival:
                                <span class="text-[#00ff66]">
                                    {formatoEstilo(jugador.estiloDefensivoAnalizado)}
                                </span>
                            </p>
                        
                    </div>

                    {#if jugador.disponible}

                        <!-- PROBABILIDADES -->
                        <div class="space-y-4">

                            <!-- GOLES -->
                            <div class="bg-black/20 rounded-xl p-4">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="text-sm font-semibold text-gray-300">
                                        <i class="fa-solid fa-futbol text-[#00ff66] mr-2"></i>
                                        Marcar 1 gol o más
                                    </span>

                                    <span class="text-xl font-black text-[#00ff66]">
                                        {formatoPorcentaje(jugador.probabilidades.goles.alMenos1)}
                                    </span>
                                </div>

                                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-[#00ff66] rounded-full transition-all"
                                        style={`width: ${porcentaje(jugador.probabilidades.goles.alMenos1)}%`}
                                    ></div>
                                </div>
                            </div>

                            <!-- ASISTENCIAS -->
                            <div class="bg-black/20 rounded-xl p-4">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="text-sm font-semibold text-gray-300">
                                        <i class="fa-solid fa-handshake text-blue-400 mr-2"></i>
                                        1 asistencia o más
                                    </span>

                                    <span class="text-xl font-black text-blue-400">
                                        {formatoPorcentaje(jugador.probabilidades.asistencias.alMenos1)}
                                    </span>
                                </div>

                                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-blue-400 rounded-full transition-all"
                                        style={`width: ${porcentaje(jugador.probabilidades.asistencias.alMenos1)}%`}
                                    ></div>
                                </div>
                            </div>

                            <!-- TIROS A PUERTA -->
                            <div class="bg-black/20 rounded-xl p-4">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="text-sm font-semibold text-gray-300">
                                        <i class="fa-solid fa-bullseye text-yellow-400 mr-2"></i>
                                        1 tiro a puerta o más
                                    </span>

                                    <span class="text-xl font-black text-yellow-400">
                                        {formatoPorcentaje(jugador.probabilidades.tirospuerta.alMenos1)}
                                    </span>
                                </div>

                                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-yellow-400 rounded-full transition-all"
                                        style={`width: ${porcentaje(jugador.probabilidades.tirospuerta.alMenos1)}%`}
                                    ></div>
                                </div>

                                <p class="text-xs text-gray-500 mt-2">
                                    2 o más:
                                    {formatoPorcentaje(jugador.probabilidades.tirospuerta.alMenos2)}
                                </p>
                            </div>

                            <!-- FALTAS COMETIDAS -->
                            <div class="bg-black/20 rounded-xl p-4">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="text-sm font-semibold text-gray-300">
                                        <i class="fa-solid fa-triangle-exclamation text-orange-400 mr-2"></i>
                                        1 falta cometida o más
                                    </span>

                                    <span class="text-xl font-black text-orange-400">
                                        {formatoPorcentaje(jugador.probabilidades.faltascometidaspartido.alMenos1)}
                                    </span>
                                </div>

                                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-orange-400 rounded-full transition-all"
                                        style={`width: ${porcentaje(jugador.probabilidades.faltascometidaspartido.alMenos1)}%`}
                                    ></div>
                                </div>
                            </div>

                            <!-- FALTAS RECIBIDAS -->
                            <div class="bg-black/20 rounded-xl p-4">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="text-sm font-semibold text-gray-300">
                                        <i class="fa-solid fa-person-circle-exclamation text-purple-400 mr-2"></i>
                                        1 falta recibida o más
                                    </span>

                                    <span class="text-xl font-black text-purple-400">
                                        {formatoPorcentaje(jugador.probabilidades.faltasrecibidaspartido.alMenos1)}
                                    </span>
                                </div>

                                <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        class="h-full bg-purple-400 rounded-full transition-all"
                                        style={`width: ${porcentaje(jugador.probabilidades.faltasrecibidaspartido.alMenos1)}%`}
                                    ></div>
                                </div>
                            </div>

                        </div>

                        <!-- INFORMACIÓN -->
                        <div class="border-t border-white/10 pt-4">
                            <p class="text-xs text-gray-500">
                                Probabilidades estimadas mediante modelo Poisson,
                                calculadas a partir del historial del jugador
                                contra este estilo defensivo.
                            </p>
                        </div>
                    <!-- ANÁLISIS POR PUNTUACIÓN DEL RIVAL -->
<div class="border-t border-white/10 pt-5 space-y-4">

    <h3 class="text-lg font-bold text-white">
        ⭐ Rendimiento según puntuación del rival
    </h3>

    {#if jugador.analisisPorPuntuacion.disponible}

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">

            {#each [
                { nombre: "Goles", campo: "goles", color: "text-[#00ff66]" },
                { nombre: "Asistencias", campo: "asistencias", color: "text-blue-400" },
                { nombre: "Tiros a puerta", campo: "tirospuerta", color: "text-yellow-400" },
                { nombre: "Faltas cometidas", campo: "faltascometidaspartido", color: "text-orange-400" },
                { nombre: "Faltas recibidas", campo: "faltasrecibidaspartido", color: "text-purple-400" }
            ] as stat}

                <div class="bg-black/20 rounded-xl p-4">
                    <p class="text-sm text-gray-300 mb-2">
                        {stat.nombre}
                    </p>

                    <p class="text-xs text-gray-500">
                        Promedio: 
                        {formatoNumero(jugador.analisisPorPuntuacion.prediccion[stat.campo])}
                    </p>

                    <strong class={`text-xl font-black ${stat.color}`}>
                        {formatoPorcentaje(jugador.analisisPorPuntuacion.probabilidades[stat.campo].alMenos1)}
                    </strong>
                    <span class="text-xs text-gray-500">
                        Probabilidad de 1 o más
                    </span>
                </div>

            {/each}

        </div>

    {:else}

        <p class="text-sm text-yellow-400">
            {jugador.analisisPorPuntuacion.mensaje}
        </p>

    {/if}

</div>

                    {:else}

                        <div class="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                            <p class="text-sm text-yellow-400">
                                {jugador.mensaje}
                            </p>
                        </div>

                    {/if}

                </article>

            {/each}

        </div>
    </section>
    {/if}
    {#if analisisLocal && analisisVisitante}

    <div class="max-w-7xl mx-auto mt-16 space-y-8">

        <!-- CABECERA DE RESULTADOS -->
        <div class="border-b border-white/10 pb-6">

            <span class="text-[#00ff66] text-xs font-bold tracking-[3px]">
                PREDICTPRO / RESULTADOS ESTADÍSTICOS
            </span>

            <h2 class="text-2xl md:text-3xl font-black mt-3">
                Comparativa de comportamiento
            </h2>

            <p class="text-gray-500 text-sm mt-2">
                Análisis histórico según los estilos de juego de los rivales.
            </p>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">

                <div class="bg-[#111a22] border border-[#00ff66]/30 rounded-xl p-4">
                    <p class="text-xs text-[#00ff66] font-bold">
                        EQUIPO 01
                    </p>
                    <h3 class="font-black mt-1">
                        {equipoLocalSeleccionado?.nombre}
                    </h3>
                    <p class="text-gray-500 text-xs mt-2">
                        {analisisLocal.totalPartidos} partidos analizados
                    </p>
                </div>

                <div class="bg-[#111a22] border border-blue-400/30 rounded-xl p-4">
                    <p class="text-xs text-blue-400 font-bold">
                        EQUIPO 02
                    </p>
                    <h3 class="font-black mt-1">
                        {equipoVisitanteSeleccionado?.nombre}
                    </h3>
                    <p class="text-gray-500 text-xs mt-2">
                        {analisisVisitante.totalPartidos} partidos analizados
                    </p>
                </div>

            </div>
        </div>


        <!-- 1. ANÁLISIS POR DEFENSA RIVAL -->
        <section class="bg-[#111a22] border border-white/10 rounded-2xl p-5 md:p-6">

            <div class="mb-6">
                <span class="text-[#00ff66] text-xs font-bold tracking-widest">
                    ANÁLISIS 01
                </span>

                <h3 class="text-xl font-black mt-2">
                    Contra estilos defensivos
                </h3>

                <p class="text-gray-500 text-xs mt-2">
                    Comportamiento frente a la forma de defender del rival.
                </p>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full min-w-[650px] text-sm text-left">

                    <thead>
                        <tr class="text-gray-400 border-b border-white/10">
                            <th class="py-4 pr-4">Defensa rival</th>
                            <th class="py-4 px-4 text-[#00ff66]">
                                {equipoLocalSeleccionado?.nombre}
                            </th>
                            <th class="py-4 px-4 text-blue-400">
                                {equipoVisitanteSeleccionado?.nombre}
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {#each analisisLocal.porEstiloDefensivoRival as grupo, i}
                            <tr class="border-b border-white/5">

                                <td class="py-5 pr-4 font-bold">
                                    {formatoEstilo(grupo.estilo)}
                                </td>

                                <td class="py-5 px-4 text-gray-300 text-xs leading-6">
                                    {resumenEstadisticas(grupo)}
                                </td>

                                <td class="py-5 px-4 text-gray-300 text-xs leading-6">
                                    {resumenEstadisticas(
                                        analisisVisitante.porEstiloDefensivoRival[i]
                                    )}
                                </td>

                            </tr>
                        {/each}
                    </tbody>

                </table>
            </div>

        </section>


        <!-- 2. ANÁLISIS POR ATAQUE RIVAL -->
        <section class="bg-[#111a22] border border-white/10 rounded-2xl p-5 md:p-6">

            <div class="mb-6">
                <span class="text-blue-400 text-xs font-bold tracking-widest">
                    ANÁLISIS 02
                </span>

                <h3 class="text-xl font-black mt-2">
                    Contra estilos ofensivos
                </h3>

                <p class="text-gray-500 text-xs mt-2">
                    Comportamiento frente a las diferentes formas de atacar del rival.
                </p>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full min-w-[650px] text-sm text-left">

                    <thead>
                        <tr class="text-gray-400 border-b border-white/10">
                            <th class="py-4 pr-4">Ataque rival</th>
                            <th class="py-4 px-4 text-[#00ff66]">
                                {equipoLocalSeleccionado?.nombre}
                            </th>
                            <th class="py-4 px-4 text-blue-400">
                                {equipoVisitanteSeleccionado?.nombre}
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {#each analisisLocal.porEstiloOfensivoRival as grupo, i}
                            <tr class="border-b border-white/5">

                                <td class="py-5 pr-4 font-bold">
                                    {formatoEstilo(grupo.estilo)}
                                </td>

                                <td class="py-5 px-4 text-gray-300 text-xs leading-6">
                                    {resumenEstadisticas(grupo)}
                                </td>

                                <td class="py-5 px-4 text-gray-300 text-xs leading-6">
                                    {resumenEstadisticas(
                                        analisisVisitante.porEstiloOfensivoRival[i]
                                    )}
                                </td>

                            </tr>
                        {/each}
                    </tbody>

                </table>
            </div>

        </section>

    </div>

    {/if}
    

</section>


<!-- MODAL DE ACCESO RESTRINGIDO -->
{#if mostrarModal}

    <div
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm px-5"
    >

        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            class="relative w-full max-w-md bg-[#0E131F] border border-white/10 rounded-2xl p-7 shadow-[0_0_50px_#00ff6615]"
        >

            <!-- ICONO -->
            <div class="w-16 h-16 mx-auto rounded-2xl bg-[#00ff66]/10 border border-[#00ff66]/20 flex items-center justify-center mb-6">
                <i class="fa-solid fa-triangle-exclamation text-3xl text-yellow-400"></i>
            </div>

            <div class="text-center">

                <span class="text-[#00ff66] text-xs font-bold tracking-widest uppercase">
                    ACCESO RESTRINGIDO
                </span>

                <h2
                    id="modal-title"
                    class="text-2xl font-black text-white mt-3 mb-3"
                >
                    ¡Un momento!
                </h2>

                <p class="text-gray-400 text-sm leading-relaxed mb-7">
                    Para acceder a esta sección necesitas iniciar sesión
                    con una cuenta activa de PredictPro.
                    Identifícate para continuar.
                </p>

                <!-- ACEPTAR -->
                <button
                    type="button"
                    onclick={irLogin}
                    class="w-full py-3.5 rounded-xl bg-[#00ff66] text-black font-extrabold text-sm hover:bg-[#00e65c] transition-all hover:shadow-[0_0_25px_#00ff6640]"
                >
                    Aceptar
                </button>

            </div>

        </div>

    </div>

{/if}
{#if cargandoAnalisis}
    <div class="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">

        <div class="w-full max-w-sm bg-[#101827] border border-white/10 rounded-2xl p-7 shadow-2xl text-center">

            <!-- ICONO -->
            <div class="w-16 h-16 mx-auto rounded-2xl bg-[#00ff66]/10 border border-[#00ff66]/20 flex items-center justify-center mb-5">

                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke-width="1.8"
                    stroke="currentColor"
                    class="w-9 h-9 text-[#00ff66] animate-pulse"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M3 3v18h18"
                    />
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M7 14l4-4 4 4 6-7"
                    />
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M17 7h4v4"
                    />
                </svg>
            
            </div>

            <h3 class="text-white font-bold text-lg mb-2">
                Analizando equipos
            </h3>

            <p class="text-gray-400 text-sm mb-6">
                Evaluando historiales, estilos tácticos y estadísticas de jugadores...
            </p>

            <!-- BARRA DE PROGRESO -->
            <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-3">
                <div
                    class="h-full bg-[#00ff66] rounded-full transition-all duration-100"
                    style={`width: ${progresoCarga}%`}
                ></div>
            </div>

            <div class="flex justify-between text-xs">
                <span class="text-gray-500">Procesando información</span>
                <span class="text-[#00ff66] font-bold tabular-nums">
                    {progresoCarga}%
                </span>
            </div>

        </div>
    </div>
{/if}
