<!-- <script>
import { onMount } from "svelte";
import { AnalisisGlobalCorners } from "#lib/utils/analisisCorners.js";
import { AnalisisCornersPorNivel } from "#lib/utils/analisisCorners.js";
import matchTeam from "../../conexiones/matchAxios.js";


let encuentros = $state([]);
let datosCorners = $state({
    mediaGlobal: 0,
    totalObservaciones: 0,
    comparacion: []
});
let datosCornersNivel = $state({
    mediaGlobal: 0,
    totalObservaciones: 0,
    porNivelEquipo: [],
    porNivelRival: [],
    enfrentamientos: []
});

const cargarDatos = async () => {
    try {
        const response = await matchTeam.get("/all");

        encuentros = response.data.matchs;

        datosCorners = AnalisisGlobalCorners(encuentros);
        datosCornersNivel = AnalisisCornersPorNivel(encuentros);
        console.log("ANÁLISIS GLOBAL CORNERS:", datosCorners);

    } catch (error) {
        console.error("ERROR:", error);
    }
};
onMount(() => {
    cargarDatos();
});

</script>
<main>

    <div class="mb-5 grid grid-cols-2 gap-3">

        <div class="rounded-xl border border-[#1e293b] bg-[#111a22] p-4">
            <p class="text-xs text-gray-400">Media global de córners</p>
            <p class="mt-2 text-2xl font-bold text-[#00ff66]">
                {datosCorners.mediaGlobal}
            </p>
        </div>
    
        <div class="rounded-xl border border-[#1e293b] bg-[#111a22] p-4">
            <p class="text-xs text-gray-400">Observaciones analizadas</p>
            <p class="mt-2 text-2xl font-bold text-white">
                {datosCorners.totalObservaciones}
            </p>
        </div>
    
    </div>
    
    <div class="w-full overflow-x-auto rounded-xl border border-[#1e293b] bg-[#111a22]">
    
        <table class="w-full min-w-[950px] text-sm text-left">
    
            <thead class="bg-[#080d12] text-xs uppercase tracking-wider text-gray-400">
                <tr>
                    <th class="px-4 py-4">Ofensivo</th>
                    <th class="px-4 py-4">Defensivo rival</th>
                    <th class="px-4 py-4 text-center">Muestras</th>
                    <th class="px-4 py-4 text-center">Media real</th>
                    <th class="px-4 py-4 text-center">Media ajustada</th>
                    <th class="px-4 py-4 text-center">Diferencia</th>
                    <th class="px-4 py-4 text-center">Variación</th>
                    <th class="px-4 py-4 text-center">Fiabilidad</th>
                </tr>
            </thead>
    
            <tbody class="divide-y divide-[#1e293b]">
    
                {#each datosCorners.comparacion as dato}
                    <tr class="transition-colors hover:bg-[#18232d]">
    
                        <td class="px-4 py-4 text-white capitalize">
                            {dato.ofensivo.replaceAll("_", " ")}
                        </td>
    
                        <td class="px-4 py-4 text-gray-300 capitalize">
                            {dato.defensivo.replaceAll("_", " ")}
                        </td>
    
                        <td class="px-4 py-4 text-center text-gray-300">
                            {dato.muestras}
                        </td>
    
                        <td class="px-4 py-4 text-center text-gray-300">
                            {dato.mediaReal}
                        </td>
    
                        <td class="px-4 py-4 text-center font-bold text-white">
                            {dato.mediaAjustada}
                        </td>
    
                        <td class="px-4 py-4 text-center font-bold"
                            class:text-[#00ff66]={dato.diferencia > 0}
                            class:text-red-400={dato.diferencia < 0}
                            class:text-gray-400={dato.diferencia === 0}>
                            {dato.diferencia > 0 ? "+" : ""}
                            {dato.diferencia}
                        </td>
    
                        <td class="px-4 py-4 text-center text-gray-300">
                            {dato.diferenciaPorcentual > 0 ? "+" : ""}
                            {dato.diferenciaPorcentual}%
                        </td>
    
                        <td class="px-4 py-4 text-center">
                            <span class="rounded-md bg-white/5 px-2 py-1 text-xs text-gray-300">
                                {dato.fiabilidad}
                            </span>
                        </td>
    
                    </tr>
                {/each}
    
            </tbody>
        </table>
    </div>
       
    
</main>

<section class="space-y-3">

    <div>
        <h2 class="text-lg font-bold text-white">
            Comparación de córners por nivel
        </h2>
        <p class="text-xs text-gray-400">
            Córners generados por equipos de menor y mayor nivel.
        </p>
    </div>

    <div class="w-full overflow-x-auto rounded-xl border border-[#1e293b] bg-[#111a22]">

        <table class="w-full min-w-[1050px] text-sm text-left">

            <thead class="bg-[#080d12] text-xs uppercase tracking-wider text-gray-400">
                <tr>
                    <th class="px-4 py-4">Enfrentamiento</th>
                    <th class="px-4 py-4 text-center">Muestras</th>
                    <th class="px-4 py-4 text-center">Córners nivel inferior</th>
                    <th class="px-4 py-4 text-center">Córners nivel superior</th>
                    <th class="px-4 py-4 text-center">Diferencia</th>
                    <th class="px-4 py-4 text-center">Total córners</th>
                    <th class="px-4 py-4 text-center">Fiabilidad</th>
                </tr>
            </thead>

            <tbody class="divide-y divide-[#1e293b]">

                {#each datosCornersNivel.comparacion as dato, i (`${dato.nivelInferior}-${dato.nivelSuperior}`)}

                    <tr class="transition-colors hover:bg-[#18232d]">

                        <td class="px-4 py-4 font-bold text-white">
                            {dato.nivelInferior} ★ vs {dato.nivelSuperior} ★
                        </td>

                        <td class="px-4 py-4 text-center text-gray-300">
                            {dato.muestras}
                        </td>

                        <td class="px-4 py-4 text-center font-bold text-[#00ff66]">
                            {dato.mediaInferiorAjustada}
                        </td>

                        <td class="px-4 py-4 text-center font-bold text-white">
                            {dato.mediaSuperiorAjustada}
                        </td>

                        <td class="px-4 py-4 text-center font-bold"
                            class:text-[#00ff66]={dato.diferencia > 0}
                            class:text-red-400={dato.diferencia < 0}
                            class:text-gray-400={dato.diferencia === 0}>

                            {dato.diferencia > 0 ? "+" : ""}
                            {dato.diferencia}

                        </td>

                        <td class="px-4 py-4 text-center font-bold text-white">
                            {dato.mediaTotal}
                        </td>

                        <td class="px-4 py-4 text-center">
                            <span class="rounded-md bg-white/5 px-2 py-1 text-xs text-gray-300">
                                {dato.fiabilidad}
                            </span>
                        </td>

                    </tr>

                {/each}

            </tbody>

        </table>

    </div>

    <p class="text-xs text-gray-500">
        Las medias de córners están ajustadas hacia la media global.
        La diferencia positiva indica mayor generación de córners
        por parte del equipo de menor nivel.
    </p>

</section> -->

<div>
<h1>Working....</h1>
</div>