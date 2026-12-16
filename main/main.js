/**
 * 
 * @param {any} o 
 * @returns {boolean}
 */
function isObj(o) {
    return typeof o === 'object' && !Array.isArray(o) && o !== null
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

let map = null;
async function initMap() {
    const token = await fetchText('./mapbox_universal.token')
    map = new mapboxgl.Map({
        accessToken: token,
        container: 'map', // container ID
        style: 'mapbox://styles/mapbox/satellite-v9', // style URL
        zoom: 10.5, // starting zoom
        center: [-122.3626438965025, 47.623469940234047] // starting center
    });
}
initMap();

document.addEventListener('DOMContentLoaded', () => {
    // params = new URLSearchParams(window.location.search);
    // if (params.has('projectid')) {
    //     loadProject(params.get('projectid'));
    // }
});

const eSectionMap = $('section-map');
window.addEventListener('scroll', () => {
    const stickyTop = parseInt(window.getComputedStyle(eSectionMap).top);
    const currentTop = eSectionMap.getBoundingClientRect().top;
    eSectionMap.classList.toggle('stuck', currentTop <= stickyTop);
})

const resizeObserver = new ResizeObserver(() => {
    if (map) map.resize();
})
resizeObserver.observe($('map'));