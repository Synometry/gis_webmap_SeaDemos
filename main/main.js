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
    });
});
updateSectionSelectionDiv();

$('map-exp-button').addEventListener('click', (e) => {
    $('map-frame').classList.toggle("expanded");
});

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