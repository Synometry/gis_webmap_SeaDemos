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
function centroid(coordinates) {
    console.log(coordinates, Array.isArray(coordinates[0][0][0]));
    if (Array.isArray(coordinates[0][0][0])) { // Checking for multipolygons
        let maxCount = 0;
        let maxArray = null;
        // Chooses polygon part with more vertices (more likely to be largest poly)
        coordinates.forEach(a => {
            a = a[0];
            console.log(`${a.length} ? ${maxCount}`)
            if (a.length > maxCount) {
                console.log("replacing...")
                maxCount = a.length;
                maxArray = a;
            }
        });
        console.log(`Chose polygon with ${maxCount} vertices`)
        coordinates = maxArray;
    } else coordinates = coordinates[0];
    const pairs = new Set(coordinates);
    const centroid = [0, 0];
    let n = 0;
    pairs.forEach(c => {
        centroid[0] += c[0];
        centroid[1] += c[1];
        n++;
    });
    return [centroid[0]/n, centroid[1]/n];
}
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
const htmlLib = {};
/**
 * Looks for a scrap of html text under "key" and replaces the text's parameters with values supplied by params.
 * @param {string} key the key of the html template to format
 * @param {object} params the parameter-value pairs used to format the html template
 * @returns 
 */
function parseHTMLScrap(key, params) {
    /**
     * @type {string}
     */
    let s = htmlLib[key];
    for (const [k, v] of Object.entries(params)) {
        let r_token = `\${${k}}`;
        s = s.includes(r_token) ? s.replace(r_token, v) : s;
    }
    return s;
}
/**
 * @param {string} path
 * @returns {object}
 */
async function fetchJSON(path) {
    try {
        const response = await fetch(path);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Could not load file at \'${path}\':`, error);
    }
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

let dataLib = {
    cras_json: null
};
function getCRAByID(id) {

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
    fetchJSON("../ext_data/reporting_areas.geojson").then(result => {
        dataLib.cras_json = result;
        callNowOrOnLoad(loadMapLayer_ReportingAreas);
        console.log(result);
    });
}
initMap();
/**
 * If the map is loaded, calls function - otherwise gives it to map's load event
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
        htmlLib.cra_popup_content = result;
    });
}
function loadMapLayer_ReportingAreas() {
    map.addSource("data_cras", {
        type: "geojson",
        data: dataLib.cras_json
    });
    map.addLayer({
        "id": "layer_cras",
        "type": "fill",
        "source": "data_cras",
        "paint": {
            "fill-color": "#0080ff",
            "fill-outline-color": "#000"
        }
    });
    map.addInteraction("layer_cras-click-inter", {
        type: "dblclick",
        target: {layerId: "layer_cras"},
        handler: e => {
            const coords = centroid(dataLib.cras_json.features[e.feature.id].geometry.coordinates);
            const alias = e.feature.properties.gen_alias;
            const geoid = e.feature.properties.geoid20;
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
}

document.addEventListener('DOMContentLoaded', () => {
    // params = new URLSearchParams(window.location.search);
    // if (params.has('projectid')) {
    //     loadProject(params.get('projectid'));
    // }
});