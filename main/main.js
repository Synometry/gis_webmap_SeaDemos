import polylabel from "https://cdn.jsdelivr.net/npm/polylabel@2.0.1/+esm";

const library = {
    geojson: {
            cras_json: null,
            tracts_json: null,
            permits_json: null
        },
    html: {},
    csv: {}
};

const data_dirs = [
    "./assets/",
    "../ext_data/", // fallback
];

/**
 * Determines if value "o" is strictly an object
 * @param {any} o 
 * @returns {boolean}
 */
function isObj(o) {
    return typeof o === 'object' && !Array.isArray(o) && o !== null
}
/**
 * Returns an array containing all integers from start to stop, exclusive of stop.
 * Assumes both parameters are integers.
 * @param {number} start 
 * @param {number} stop 
 * @returns {number[]}
 */
function range(start, stop) {
    return Array.from(Array(stop - start), (e, i) => i + start);
}
const centroid_precision = 0.00001;
/**
 * Calculates the centroid of the coordinate array
 * @param {[number, number][] | [number, number][][]} coordinates
 * @returns {[number, number]}
 */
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
/** CSV processing runs dangerously close to what I consider "fooling around" */
class Table {
    colNames = [];
    colTypes = [];

    col(colName) {
        return new Column(this, colName, this.colTypes[this.colNames.indexOf(colName)]);
    }
};
class Column {
    /**
     * Do not access
     * @type {Table}
     */
    _table;
    /** @type {string} */
    colName;
    /** @type {string} */
    colType;
    /** @type {int[]} */
    indices = [];
    constructor(parent, colName, colType, indices) {
        this._table = parent;
        this.colName = colName;
        this.colType = colType;
        if (indices) this.indices = indices;
    }
    /**
     * Returns the length of the column
     * @returns {number}
     */
    length() {
        return this.isView() ? this.indices.length : this._table[this.colName].length;
    }
    /**
     * Tells if the Column is a view of a Table's column or the whole thing
     * @returns {boolean}
     */
    isView() {
        return this.indices.length > 0;
    }
    /**
     * Tells if the Column's type is numeric
     * @returns {boolean}
     */
    isNumeric() {
        return ["Integer", "Decimal"].includes(this.colType);
    }
    /**
     * Returns the Column as an array, which holds a shallow copy of the Column's values.
     * @returns {any[]}
     */
    asArray() {
        return this.isView() ?
            this.indices.map(i => {
                return this._table[this.colName][indices[i]]
            }) :
            [..._table[this.colName]];
    }
    /**
     * Gets a value of the Column
     * @param {number} i - index of column to retrieve. A Column's first value will always be at i=0.
     * @returns {any}
     */
    get(i) {
        return this._table[this.colName][indices[i]];
    }
    /**
     * Finds the minimum value of the Column
     * @returns {number} The minimum value of this Column
     */
    min() {
        if (!this.isNumeric()) throw new TypeError("Calling \"min()\" on non-numeric Column!");
        return Math.min(...this.asArray());
    }
    /**
     * Finds the maximum value of the Column
     * @returns {number} The maximum value of this Column
     */
    max() {
        if (!this.isNumeric()) throw new TypeError("Calling \"max()\" on non-numeric Column!");
        return Math.min(...this.asArray());
    }
    /**
     * Calculates the sum of the Column's values
     * @returns {number}
     */
    sum() {
        if (!this.isNumeric()) throw new TypeError("Calling \"max()\" on non-numeric Column!");
        const tot = 0;
        const l = this.length();
        for (let i = 0; i < l; i++) {
            tot += this.get(i);
        }
        return tot;
    }
    sliceIndex(start, stop=null) {
        if (!stop) stop = this.length();
        if (start > this.length()) throw new RangeError(`Start index (${start}) greater than length of array!`);
        if (start > stop) throw new RangeError(`Start index (${start}) greater than stop index (${stop})!`);
        return new Column(this._table, this.colName, this.colType,
            this.isView() ? this.indices.slice(start, stop) : range(start, stop));
    }
    sliceConditional(condition) {
        // [operand, arg1, arg2, ...]
        function formFunction_binaryHelper(expr1, expr2, func) {
            const func1 = formFunction(expr1);
            const func2 = formFunction(expr2);
            return (v, i) => func(func1(v, i), func2(v, i));
        }
        function formFunction(con) {
            switch (con[0]) {
                case "literal": {
                    let lit = con[1];
                    return (v, i) => lit;
                };
                case "get": return (v, i) => v;
                case "index": return (v, i) => i;
                case "==": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 == v2);
                case "===": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 === v2);
                case "!=": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 != v2);
                case "!==": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 !== v2);
                case ">": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 > v2);
                case "<": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 < v2);
                case ">=": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 >= v2);
                case "<=": return formFunction_binaryHelper(con[1], con[2], (v1, v2) => v1 <= v2);
                case "and": {
                    const funcs = con.slice(1).map(expr => formFunction(expr));
                    return (v, i) => funcs.every(func => func(v, i));
                };
                case "or": {
                    const funcs = con.slice(1).map(expr => formFunction(expr));
                    return (v, i) => funcs.some(func => func(v, i));
                };
                default: throw new SyntaxError(`${con[0]} is not a valid condition operator!`);
            }
        }
        const func_filter = formFunction(condition);
        return new Column(this._table, this.colName, this.colType, this.isView() ?
            this.indices.filter((v, i) => func_filter(this._table[this.colName][v], i)) :
            range(0, this.length()).filter((v, i) => func_filter(this._table[this.colName][v], i))
        );
    }
}
const csvTypeCastLookup = {
    "Integer": str => {return parseInt(str, 10)},
    "Decimal": str => {return +str},
    "String": str => {return str}
};
/**
 * 
 * @param {string} text contents of a .csv file
 * @returns {object}
 */
function parseCSV(text) {
    const table = {};
    const lines = text.split('\n');
    table.colNames = lines[0].split(',').map(col => {return col.trim()});
    table.colNames.forEach(col => {
        table[col] = [];
    });
    table.colTypes = lines[1].split(',').map(val => {
        // https://stackoverflow.com/questions/175739/how-can-i-check-if-a-string-is-a-valid-number
        if (!isNaN(val) && !isNaN(parseFloat(val))) {
            if (Number.isInteger(+val)) return "Integer";
            return "Decimal";
        } else {
            return "String";
        }
    });
    lines.slice(1).forEach(line => {
        if (!line) return;
        const row = line.split(',');
        for (const i in row) {
            const colName = table.colNames[i];
            const colType = table.colTypes[i];
            table[colName].push(csvTypeCastLookup[colType](row[i]));
        }
    });
    console.log(table);
    return table;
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
    fetchText("../ext_data/cra_aggregated_view.csv").then(result => {
        parseCSV(result);
    });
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
                "#a3d559",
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