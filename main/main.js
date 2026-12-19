import polylabel from "https://cdn.jsdelivr.net/npm/polylabel@2.0.1/+esm";

const library = {
    geojson: {
            cras_json: null,
            tracts_json: null,
            permits_json: null
        },
    html: {},
};

const data_dirs = [
    "./assets/",
    "../ext_data/", // fallback
];

/**
 * 
 * @param {any} o 
 * @returns {boolean}
 */
function isObj(o) {
    return typeof o === 'object' && !Array.isArray(o) && o !== null
}
/**
 * Calculates the centroid of the coordinate array
 * @param {[number, number][] | [number, number][][]} coordinates
 * @returns {[number, number]}
 */
const centroid_precision = 0.00001;
function centroid(coordinates) {
    // console.log(coordinates, Array.isArray(coordinates[0][0][0]));
    if (Array.isArray(coordinates[0][0][0])) { // Checking for multipolygons
        let maxDist = 0;
        let maxPoint = null;
        // Chooses polygon part with more vertices (more likely to be largest poly)
        coordinates.forEach(a => {
            let p = polylabel(a, centroid_precision);

            // console.log(`${p.distance} ? ${maxDist}`)
            if (p.distance > maxDist) {
                // console.log("replacing...")
                maxDist = p.distance;
                maxPoint = p;
            }
        });
        // console.log(`Chose point with distance ${maxDist}`)
        return maxPoint;
    } else {
        return polylabel(coordinates, centroid_precision);
    }
}
/** Too close to "fooling around" for my liking */
// const csvTypeCastLookup = {
//     "Integer": str => {return parseInt(str, 10)},
//     "Decimal": str => {return +str},
//     "String": str => {return str}
// }
// /**
//  * 
//  * @param {string} text 
//  */
// function parseCSV(text) {
//     const table = {};
//     const lines = text.split('\n');
//     table.colNames = lines[0].split(',').map(col => {return col.trim()});
//     table.colNames.forEach(col => {
//         table[col] = [];
//     });
//     table.colTypes = lines[1].split(',').map(val => {
//         // https://stackoverflow.com/questions/175739/how-can-i-check-if-a-string-is-a-valid-number
//         if (!isNaN(val) && !isNaN(parseFloat(val))) {
//             if (Number.isInteger(+val)) return "Integer";
//             return "Decimal";
//         } else {
//             return "String";
//         }
//     });
//     lines.slice(1).forEach(line => {
//         if (!line) return;
//         const row = line.split(',');
//         for (const i in row) {
//             const colName = table.colNames[i];
//             const colType = table.colTypes[i];
//             table[colName].push(csvTypeCastLookup[colType](row[i]));
//         }
//     });
//     console.log(table);
//     return table;
// }
/**
 * @param {string} id
 * @returns {Element}
 **/
function $(id) { return document.getElementById(id); }

/**
 * @param {string} className
 * @returns {Element}
 **/
function _(className) { return document.getElementsByClassName(className)[0]; }

/**
 * 
 * @param {string} className 
 * @returns {HTMLCollectionOf<Element>}
 */
function _a(className) { return document.getElementsByClassName(className); }

/**
 * 
 * @param {string} path
 * @returns {string} 
 */
async function fetchText(path) {
    try {
        const response = await fetch(path);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.text();
    } catch (error) {
        console.error(`Could not load file at \'${path}\':`, error);
    }
}
/**
 * Looks for a scrap of html text under "key" and replaces the text's parameters with values supplied by params.
 * @param {string} key the key of the html template to format
 * @param {object} params the parameter-value pairs used to format the html template
 * @returns 
 */
function parseHTMLScrap(key, params) {
    /** @type {string} */
    let s = library.html[key];
    for (const [k, v] of Object.entries(params)) {
        let r_token = `\${${k}}`;
        s = s.includes(r_token) ? s.replace(r_token, v) : s;
    }
    return s;
}
/**
 * @param {string} path
 * @returns {Promise<object>}
 */
async function _fetchJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
}

async function fetchJSON(filename) {
    for (const dir of data_dirs) {
        // console.log(`looking for \"${filename}\" in directory ${dir}...`);
        try {
            return await _fetchJSON(dir + filename);
        } catch (error) {
        }
    }
    throw new Error(`Found no file named ${filename}!`);
}

function getSelectedSection() {
    return document.querySelector("#side-panel>button.selected");
}
function updateSectionSelectionDiv() {
    let div = $("section-selector");
    let sel = getSelectedSection();
    let r = sel.getBoundingClientRect();
    div.style.height = `${r.height}px`;
    div.style.width = `${r.width}px`;
    div.style.top = `${sel.offsetTop}px`;
    div.style.left = `${sel.offsetLeft}px`;
    if (div.checkVisibility()) {
        setTimeout(() => {
            div.style.visibility = "visible";
        }, 500);
    }
}
function deselectSection() {
    getSelectedSection().classList.remove("selected");
}

Array.from(_a("section-button")).forEach(element => {
    element.addEventListener('click', (e) => {
        deselectSection();
        e.currentTarget.classList.add("selected");
        updateSectionSelectionDiv();

        const eTargetSection = $(e.currentTarget.dataset.sectionId)
        eTargetSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
        $('map-frame').classList.remove("expanded");
    });
});
updateSectionSelectionDiv();

$("map-legend").addEventListener("wheel", (e) => {
    e.preventDefault();
}, {passive: false});

$('map-exp-button').addEventListener('click', (e) => {
    $('map-frame').classList.toggle("expanded");
});
$('main-panel').addEventListener('click', (e) => {
    $('map-frame').classList.remove("expanded");
});

$("legend-spatial-container").addEventListener("input", e => {
    map.setLayoutProperty(e.target.dataset.layerName, "visibility", "visible");
    e.currentTarget.querySelectorAll("input:not(:checked)").forEach(element => {
        map.setLayoutProperty(element.dataset.layerName, "visibility", "none");
    });
});

$("legend-time-field-low").addEventListener('input', (e) => {
    adjustLegendTimeInput(parseInt(e.currentTarget.value), null, null, null);
});
$("legend-time-range-low").addEventListener('input', (e) => {
    adjustLegendTimeInput(null, parseInt(e.currentTarget.value), null, null);
});
$("legend-time-field-high").addEventListener('input', (e) => {
    adjustLegendTimeInput(null, null, parseInt(e.currentTarget.value), null);
});
$("legend-time-range-high").addEventListener('input', (e) => {
    adjustLegendTimeInput(null, null, null, parseInt(e.currentTarget.value));
});

function adjustLegendTimeInput(lowField, lowRange, highField, highRange) {
    const lowUpdate = lowField != null || lowRange != null;
    const fieldUpdate = lowField != null || highField != null;
    let low = lowField + lowRange;
    let high = highField + highRange;
    if (lowUpdate) {
        if (fieldUpdate) {
            $("legend-time-range-low").value = lowField;
        } else {
            $("legend-time-field-low").value = lowRange;
        }
        high = $("legend-time-range-high").value;
    } else {
        if (fieldUpdate) {
            $("legend-time-range-high").value = highField;
        } else {
            $("legend-time-field-high").value = highRange;
        }
        low = $("legend-time-range-low").value;
    }
    if (high < low) {
        if (lowUpdate) {
            $("legend-time-range-high").value = low;
            $("legend-time-field-high").value = low;
        } else {
            $("legend-time-range-low").value = high;
            $("legend-time-field-low").value = high;
        }
    }
    adjustLegendTimeSliderBG();
}

$("legend-labels-check").addEventListener('input', (e) => {
    map.moveLayer("layer_cralabels");
    map.setLayoutProperty("layer_cralabels", "visibility", e.currentTarget.checked ? "visible" : "none");
});

function adjustLegendTimeSliderBG() {
    let slider = $("legend-time-range-high");
    let stop1 = Math.round(($("legend-time-range-low").value - slider.min)/(slider.max - slider.min) * 100);
    let stop2 = Math.round((slider.value - slider.min)/(slider.max - slider.min) * 100);
    /** Relies on :root color variables in loaded .css file */
    slider.style.background = `linear-gradient(
    to right,
    var(--color-BG1) 0% ${stop1}%,
    var(--color-2) ${stop1}% ${stop2}%,
    var(--color-BG1) ${stop2}% 100%)`;
}

let map = null;
async function initMap() {
    const token = await fetchText('./mapbox_universal.token')
    map = new mapboxgl.Map({
        accessToken: token,
        container: 'map', // container ID
        style: "mapbox://styles/holdenb/chndghysa93ib050u5v4v2gyi",
        zoom: 10.5, // starting zoom
        doubleClickZoom: false,
        center: [-122.3626438965025, 47.623469940234047] // starting center
    });
    loadHTMLScrapsAsync();
    fetchJSON("reporting_areas.geojson").then(result => {
        library.geojson.cras_json = result;
        callNowOrOnLoad(loadMapLayer_ReportingAreas);
    });
    fetchJSON("census_tracts.geojson").then(result => {
        library.geojson.tracts_json = result;
        callNowOrOnLoad(loadMapLayer_CensusTracts);
    });
    fetchJSON("seattle_permits.geojson").then(result => {
        library.geojson.permits_json = result;
        callNowOrOnLoad(loadMapLayer_SeattlePermits);
    });
    callNowOrOnLoad(loadMapLayer_craLabels);
    // fetchText("../ext_data/cra_aggregated_view.csv").then(result => {
    //     parseCSV(result);
    // });
}
initMap();
/**
 * If the map is loaded, calls function - otherwise gives it to map's load event to fire one time
 * @param {function} func 
*/
function callNowOrOnLoad(func) {
    if (!map.loaded()) {
        map.once("load", func);
    } else {
        func();
    }
}
async function loadHTMLScrapsAsync() {
    fetchText("./html_scraps/cra_popup_content.html.scrap").then(result => {
        library.html.cra_popup_content = result;
    });
}
let selectedId = null; // Unset after layer change
function loadMapLayer_ReportingAreas() {
    map.addSource("data_cras", {
        type: "geojson",
        data: library.geojson.cras_json
    });
    map.addLayer({
        "id": "layer_cras",
        "type": "fill",
        "source": "data_cras",
        "paint": {
            "fill-color": [
                "case",
                ["boolean", ["feature-state", "selected"], false],
                "#0046ad",
                [
                    "interpolate",
                    ["linear"],
                    ["get", "gross_acres"],
                    0, "#000",
                    1000, "#999",
                    2500, "#0046ad"
                ]
            ],
            "fill-outline-color": "#000"
        },
        "layout": {
            "visibility": "none"
        },
    });
    map.addInteraction("layer_cras-click-inter", {
        type: "dblclick",
        target: {layerId: "layer_cras"},
        handler: e => {
            // const coords = polylabel(dataLib.cras_json.features[e.feature.id].geometry.coordinates, 0.01);
            const coords = centroid(library.geojson.cras_json.features[e.feature.id].geometry.coordinates);
            const alias = e.feature.properties.gen_alias;
            const geoid = e.feature.properties.geoid20; // For later look up
            const gross = parseFloat(e.feature.properties.gross_acres);
            const html = parseHTMLScrap("cra_popup_content", {
                alias: alias,
                gross: gross.toFixed(2)
            });
            new mapboxgl.Popup()
                .setLngLat(coords)
                .setHTML(html)
                .addTo(map);
        }
    });
    map.on("mousemove", "layer_cras", (e) => {
        map.getCanvas().style.cursor = 'pointer';
    });
    map.on("mouseleave", "layer_cras", (e) => {
        map.getCanvas().style.cursor = '';
    });
}
function loadMapLayer_CensusTracts() {
    map.addSource("data_tracts", {
        type: "geojson",
        data: library.geojson.tracts_json
    });
    map.addLayer({
        "id": "layer_tracts",
        "type": "fill",
        "source": "data_tracts",
        "paint": {
            "fill-color": [
                "case",
                ["boolean", ["feature-state", "selected"], false],
                "#0046ad",
                [
                    "interpolate",
                    ["linear"],
                    ["get", "gross_acres"],
                    0, "#000",
                    100, "#999",
                    1000, "#0046ad"
                ]
            ],
            "fill-outline-color": "#000"
        },
        "layout": {
            "visibility": "none"
        },
    });
}
function loadMapLayer_SeattlePermits() {
    map.addSource("data_permits", {
        type: "geojson",
        data: library.geojson.permits_json
    });
    map.addLayer({
        "id": "layer_permits",
        "type": "circle",
        "source": "data_permits",
        "paint": {
            "circle-color": "#0046ad",
            "circle-radius": 2
        }
    });
}
function loadMapLayer_craLabels() {
    map.addSource("tiles_cralabels", {
        type: "raster",
        tiles: ["./assets/cra_labels_maptiles/{z}/{x}/{y}.png"],
        tileSize: 256,
        "minzoom": 11,
        "maxzoom": 15
    });
    map.addLayer({
        "id": "layer_cralabels",
        "type": "raster",
        "source": "tiles_cralabels",
        // "paint": {
        //     "circle-color": "#0046ad",
        //     "circle-radius": 2
        // }
        "layout": {
            "visibility": "none"
        },
    });
}