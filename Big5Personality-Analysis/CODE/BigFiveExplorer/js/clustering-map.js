/* =========================================================
   Clustering Map Visualization

   Two views, chosen with the "Map View" selector:

   Top Type: Colors each country by its most over-represented
   personality type (top_type), shaded by lift.
   Source: data/country_lift_TRIAL.csv

   Type N: Colors each country by the lift of one selected
   type, and shows a panel describing that type.
    Sources: data/map_lift_TRIAL.csv, data/type_questions_TRIAL.csv

   Countries whose lift is not significant are grayed out.

   References:
   https://d3-graph-gallery.com/choropleth
   https://d3js.org/d3-geo/projection
   https://d3js.org/d3-interpolate/color
   https://d3js.org/d3-array/group#index
   https://d3js.org/d3-zoom
   ========================================================= */


// One color per GMM personality type
const CLUSTER_TYPE_COLORS = ["#4e79a7", "#f28e2b", "#59a14f", "#e15759"];

// Display names for each type
const CLUSTER_TYPE_NAMES = ["Type 0", "Type 1", "Type 2", "Type 3"];

const CLUSTER_PALE_COLOR = "#f4f4f4fc";
const CLUSTER_NOT_SIGNIFICANT_COLOR = "#b8bec7f3";
const CLUSTER_NO_DATA_COLOR = "#eef0f3ee";

// Traits used in type_questions_TRIAL.csv
const CLUSTER_TRAIT_LABELS = {
    EXT: "Extraversion",
    EST: "Emotional Stability",
    AGR: "Agreeableness",
    CSN: "Conscientiousness",
    OPN: "Openness"
};


// Clustering Map State
const clusterMapState = {

    // "top" for the top-type view or type number
    selectedView: "top"

};

// Geographic features loaded from world.geojson
let clusterMapFeatures = [];

// Top-type record by country code (country_lift_TRIAL.csv)
let clusterLiftLookup = new Map();

// Per type record by country code, then type (map_lift_TRIAL.csv)
let clusterTypeLiftLookup = new Map();

// References used for map zooming
let clusterMapSvg =null;
let clusterMapZoomBehavior = null;

//Maps lift to how strongly the type color is applied
const clusterLiftScale = d3.scaleLinear()
    .range([0.25, 1])
    .clamp(true);



/** =========================================================
 * loadClusterMapGeography
 * =========================================================
 * Loads country boundaries, builds the lift lookups, and sets
 * the lift shading domain from significant records only
 */
async function loadClusterMapGeography() {

    const geography = await d3.json("data/world.geojson");
    clusterMapFeatures = geography.features;

    clusterLiftLookup = new Map(
        BigFiveData.countryLift.map(country => [
            country.country_code,
            country
        ])
    );

    clusterTypeLiftLookup = d3.index(
        BigFiveData.mapLift,
        record => record.country_code,
        record => record.type
    );


    // Gray countries don't use the shading, so they shouldn't stretch its range
    const significantLifts = [
        ...BigFiveData.countryLift,
        ...BigFiveData.mapLift
    ]
        .filter(record => record.significant)
        .map(record => record.lift);

    clusterLiftScale.domain(d3.extent(significantLifts));
}



/** =========================================================
 * getClusterSelectedType
 * =========================================================
 * @returns {number|null} Selected type, or null in the top-type view
 */
function getClusterSelectedType() {

    return clusterMapState.selectedView === "top"
        ? null
        : Number(clusterMapState.selectedView);
}


/** =========================================================
 * getClusterViewRecord
 * =========================================================
 * Returns the lift record and type to display for a feature
 * under the current view - uses getCountryCode() from map.js
 *
 * @param {Object} feature - GeoJSON country feature
 * @returns {{record: Object|undefined, type: number|undefined}}
 */
function getClusterViewRecord(feature) {

    const countryCode = getCountryCode(feature);
    const selectedType = getClusterSelectedType();

    if (selectedType === null) {

        const record = clusterLiftLookup.get(countryCode);

        return { record, type: record?.top_type };
    }

    return {
        record: clusterTypeLiftLookup.get(countryCode)?.get(selectedType),
        type: selectedType
    };
}


/** =========================================================
 * getClusterTypeShade
 * =========================================================
 * Blends from pale to the type's color based on lift.
 * Shared by the country fill and the legend so they match.
 *
 * @param {number} type - Personality type
 * @param {number} lift - Lift of that type in a country.
 * @returns {string} CSS color
 */
function getClusterTypeShade(type, lift) {

    return d3.interpolateRgb(
        CLUSTER_PALE_COLOR,
        CLUSTER_TYPE_COLORS[type]
    )(clusterLiftScale(lift));
}


/** =========================================================
 * getClusterCountryColor
 * =========================================================
 * Returns the fill color for a geographic feature
 *
 * @param {Object} feature - GeoJSON country feature
 * @returns {string} CSS color
 */
function getClusterCountryColor(feature) {

    const { record, type } = getClusterViewRecord(feature);

    // No clustering data for this country
    if (!record) {
        return CLUSTER_NO_DATA_COLOR;
    }

    //Type is not significantly overrepresented
    if (!record.significant) {
        return CLUSTER_NOT_SIGNIFICANT_COLOR;
    }

    return getClusterTypeShade(type, record.lift);
}


/** =========================================================
 * getClusterTooltipText
 * =========================================================
 * Builds tooltip text for a county under the current view
 *
 * @param {Object} feature - GeoJSON country feature
 * @returns {string} Tooltip text
 */
function getClusterTooltipText(feature) {

    const country = clusterLiftLookup.get(getCountryCode(feature));
    const {record, type } = getClusterViewRecord(feature);

    const countryName =
        country?.country ??
        feature.properties?.name ??
        "Unknown Country";

    if (!country || !record) {
        return `${countryName}\nNo clustering data`;
    }

    const liftText =
        `${record.lift.toFixed(2)}×` +
        (record.significant ? "" : " (not significant)");

    //top type view
    if (getClusterSelectedType() === null) {

        return [
            countryName,
            `Top type: ${CLUSTER_TYPE_NAMES[type]}`,
            `Lift: ${liftText}`,
            `Concentration: ${country.concentration.toFixed(2)}`,
            `Respondents: ${country.n.toLocaleString()}`
        ].join("\n");
    }

    //Single-type view
    return [
        countryName,
        `${CLUSTER_TYPE_NAMES[type]} lift: ${liftText}`,
        `Top type here: ${CLUSTER_TYPE_NAMES[country.top_type]}`,
        `Respondents: ${country.n.toLocaleString()}`
    ].join("\n");
}



/** ============================================
 * createClusterMapControls
 * ============================================
 * Map view selectorr and zoom in / out / reset buttons
 *
 * Reuses the World Map control classes for consistent styling
 */
function createClusterMapControls() {

    const controls = d3.select("#clustering-view")
        .append("div")
        .attr("class", "ranking-controls world-map-controls");

    // Map view selector
    const viewGroup =controls
        .append("div")
        .attr("class", "ranking-control-group");

    viewGroup
        .append("label")
        .attr("for", "cluster-view-select")
        .text("Map View");

    const viewOptions = [
        { value: "top", label: "Top Type (all types)" },
        ...CLUSTER_TYPE_NAMES.map((name, type) => ({
            value: String(type),
            label: name
        }))
    ];

    viewGroup
        .append("select")
        .attr("id", "cluster-view-select")
        .on("change", function () {

            clusterMapState.selectedView = this.value;

            updateClusterMap();

        })
        .selectAll("option")
        .data(viewOptions)
        .join("option")
        .attr("value", option => option.value)
        .text(option => option.label);

    controls.select("#cluster-view-select")
        .property("value", clusterMapState.selectedView);

    // Zoom navigation
    const zoomGroup = controls
        .append("div")
        .attr("class", "ranking-control-group world-map-zoom-controls");

    zoomGroup
        .append("label")
        .text("Map Navigation");

    const zoomButtons = [
        {
            label: "+",
            aria: "Zoom in",
            action: svg => svg.transition().duration(250)
                .call(clusterMapZoomBehavior.scaleBy, 1.5)
        },
        {
            label: "−",
            aria: "Zoom out",
            action: svg => svg.transition().duration(250)
                .call(clusterMapZoomBehavior.scaleBy, 1 / 1.5)
        },
        {
            label: "Reset",
            aria: "Reset map view",
            action: svg => svg.transition().duration(350)
                .call(clusterMapZoomBehavior.transform, d3.zoomIdentity)
        }
    ];

    zoomGroup.selectAll("button")
        .data(zoomButtons)
        .join("button")
        .attr("type", "button")
        .attr("class", "world-map-zoom-button")
        .attr("aria-label", button => button.aria)
        .text(button => button.label)
        .on("click", (event, button) => button.action(clusterMapSvg));
}



/** =========================================================
 * renderClusterMap
 * =========================================================
 * Draws the Clustering Map country boundaries and the
 * per-type legend gradients
 */
function renderClusterMap() {

    const container = d3.select("#clustering-view");

    //SVG dimensions
    const width = 960;
    const height = 520;

    const svg = container
        .append("svg")
        .attr("class", "world-map-svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet")
        .attr("role", "img")
        .attr("aria-label", "World map colored by personality type lift");

    // One legend gradient per type, sampled from the same fxn as the fill
    const [minimumLift, maximumLift] = clusterLiftScale.domain();
    
    const defs = svg.append("defs");

    CLUSTER_TYPE_COLORS.forEach((color, type) => {

        const gradient = defs.append("linearGradient")
            .attr("id", `cluster-type-gradient-${type}`);

        gradient.append("stop")
            .attr("offset", "0%")
            .attr("stop-color", getClusterTypeShade(type, minimumLift));

        gradient.append("stop")
            .attr("offset", "100%")
            .attr("stop-color", getClusterTypeShade(type, maximumLift));
    });

    // Natural Earth projcetion
    const projection = d3.geoNaturalEarth1()
        .fitExtent(
            [[20, 20], [width- 20, height - 90]],
            {
                type: "FeatureCollection",
                features: clusterMapFeatures
            }
        );

    const pathGenerator = d3.geoPath(projection);

    // Geographic layer that will move and scale during zoom
    const mapLayer = svg.append("g")
        .attr("class", "cluster-map-countries");

    // Draw country paths
    const countryPaths = mapLayer
        .selectAll("path")
        .data(clusterMapFeatures)
        .join("path")
        .attr("class", "world-map-country cluster-map-country")
        .attr("d", pathGenerator);

    countryPaths.append("title");

    // Zoom and pan behavior , matching the World Map
    clusterMapZoomBehavior = d3.zoom()
        .scaleExtent([1, 8])
        .extent([[0, 0], [width, height]])
        .translateExtent([[0, 0], [width, height - 70]])
        .on("zoom", event => {

            // Move and scale the map layer only
            mapLayer.attr("transform", event.transform);

        });

    clusterMapSvg = svg;

    // Attach zoom and pan to the SVG
    clusterMapSvg.call(clusterMapZoomBehavior);

    // Type description panel below the map
    container
        .append("div")
        .attr("id", "cluster-type-panel")
        .attr("class", "cluster-type-panel")
        .attr("aria-live", "polite");
}



/** ===========================================
 * updateClusterMapLegend
 * ===========================================
 * Rebuilds the legend for the current view: every type in
 * the top-type view, or just the selected type o/w,
 * plus swatches for not significant and no data
 *
 * Appended to the SVG so it stays fixed
 * while the map zooms
 */
function updateClusterMapLegend() {

    const svg = clusterMapSvg;
    const [minimumLift, maximumLift] = clusterLiftScale.domain();
    const selectedType = getClusterSelectedType();

    svg.select(".cluster-map-legend").remove();

    const shownTypes = selectedType === null
        ? CLUSTER_TYPE_COLORS.map((color, type) => type)
        : [selectedType];

    const legendItems = [
        ...shownTypes.map(type => ({
            label: CLUSTER_TYPE_NAMES[type],
            fill: `url(#cluster-type-gradient-${type})`
        })),
        { label: "Not significant", fill: CLUSTER_NOT_SIGNIFICANT_COLOR },
        { label: "No data", fill: CLUSTER_NO_DATA_COLOR }
    ];

    const titleText = selectedType === null
        ? "Most over-represented type"
        : `Over-representation of ${CLUSTER_TYPE_NAMES[selectedType]}`;

    const itemWidth = 140;
    const legendX = (960 - itemWidth * legendItems.length) / 2;

    const legend = svg.append("g")
        .attr("class", "cluster-map-legend")
        .attr("transform", `translate(${legendX}, 475)`);

    // legend title
    legend.append("text")
        .attr("x", itemWidth * legendItems.length / 2)
        .attr("y", -12)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .attr("fill", "currentColor")
        .text(`${titleText} — shade = lift ` +
              `(${minimumLift.toFixed(2)}× pale → ${maximumLift.toFixed(2)}× full)`);

    const items = legend.selectAll(".cluster-map-legend-item")
        .data(legendItems)
        .join("g")
        .attr("class", "cluster-map-legend-item")
        .attr("transform", (item, i) => `translate(${i * itemWidth}, 0)`);

    items.append("rect")
        .attr("width", 50)
        .attr("height", 12)
        .attr("fill", item => item.fill)
        .attr("stroke", "#c8cdd4");

    items.append("text")
        .attr("x", 56)
        .attr("y", 10)
        .attr("font-size", 11)
        .attr("fill", "currentColor")
        .text(item => item.label);
}



/** ===========================================
 * getClusterTypeTraitDirections
 * ===========================================
 * Infers whether a type leans higher or lower on each trait
 * from its most distinctive question for that trait
 *
 * diff is the type's average agreement minus everyone's, so
 * agreeing more with a reverse-keyed question means scoring
 * lower on the trait
 *
 * @param {Array<Object>} questions - type_questions rows for one type
 * @returns {{higher: Array<string>, lower: Array<string>}} Trait labels
 */
function getClusterTypeTraitDirections(questions) {

    const higher = [];
    const lower = [];

    questions.forEach(question => {

        const traitDirection =
            Math.sign(question.diff) * (question.is_reverse ? -1 : 1);

        const label = CLUSTER_TRAIT_LABELS[question.trait] ?? question.trait;

        if (traitDirection > 0) {
            higher.push(label);
        } else if (traitDirection < 0) {
            lower.push(label);
        }
    });

    return { higher, lower };
}


/** ===========================================
 * formatClusterList
 * ===========================================
 * Joins labels as "A", "A and B", or "A, B, and C"
 */
function formatClusterList(labels) {

    if (labels.length <= 1) {
        return labels.join("");
    }

    return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}


/** ===========================================
 * updateClusterTypePanel
 * ===========================================
 * Describes the selected type: it's trait leanings, it's most
 * distinctive questions, and where it is over-represented.
 * Shows a short hint in the top-type view.
 */

function updateClusterTypePanel() {

    const panel = d3.select("#cluster-type-panel");
    const selectedType = getClusterSelectedType();

        //clear panel
    panel.selectAll("*").remove();

    if (selectedType === null) {

        panel.append("p")
            .attr("class", "cluster-type-hint")
            .text("Each country is colored by the personality type most " +
                  "over-represented among its respondents. Select a single " +
                  "type under Map View to see where it is common and what " +
                  "distinguishes it.");

        return;
    }

    const questions = BigFiveData.typeQuestions
        .filter(question => question.type === selectedType);

    // Header with the type's color swatch
    const header = panel.append("h3")
        .attr("class", "cluster-type-title");

    header.append("span")
        .attr("class", "cluster-type-swatch")
        .style("background-color", CLUSTER_TYPE_COLORS[selectedType]);

    header.append("span")
        .text(CLUSTER_TYPE_NAMES[selectedType]);

    // Trait leaning summary
    const { higher, lower } = getClusterTypeTraitDirections(questions);

    const summaryParts = [];

    if (higher.length > 0) {
        summaryParts.push(`higher on ${formatClusterList(higher)}`);
    }

    if (lower.length >0) {
        summaryParts.push(`lower on ${formatClusterList(lower)}`);
    }

    panel.append("p")
        .attr("class", "cluster-type-summary")
        .text(`Compared with all respondents, this type leans ` +
              `${summaryParts.join(", and ")}.`);

    // Most distinctive question per trait
    const rows = panel.append("ul")
        .attr("class", "cluster-type-questions")
        .selectAll("li")
        .data(questions)
        .join("li")
        .attr("class", "cluster-type-question");

    rows.append("span")
        .attr("class", "cluster-type-question-trait")
        .text(question => CLUSTER_TRAIT_LABELS[question.trait] ?? question.trait);

    rows.append("span")
        .attr("class", "cluster-type-question-text")
        .text(question => `“${question.question_text}”`);

    rows.append("span")
        .attr("class", question => question.diff >= 0
            ? "cluster-type-question-diff cluster-type-more"
            : "cluster-type-question-diff cluster-type-less")
        .text(question =>
            `${question.diff >= 0 ? "▲ Agrees more" : "▼ Agrees less"}: ` +
            `${question.type_mean.toFixed(2)} vs ${question.overall_mean.toFixed(2)}`
        );

    // Where the type is common
    const typeRecords = BigFiveData.mapLift
        .filter(record => record.type === selectedType);

    const topCount = typeRecords.filter(record => record.is_top).length;

    const significantRecords = typeRecords
        .filter(record => record.significant)
        .sort((a, b) => d3.descending(a.lift, b.lift));

    const strongest = significantRecords
        .slice(0, 3)
        .map(record => `${record.country} (${record.lift.toFixed(2)}×)`);

    panel.append("p")
        .attr("class", "cluster-type-reach")
        .text(`Top type in ${topCount} of ${typeRecords.length} countries · ` +
              `significantly over-represented in ${significantRecords.length}` +
              (strongest.length > 0
                  ? ` · strongest in ${formatClusterList(strongest)}`
                  : ""));

    panel.append("p")
        .attr("class", "cluster-type-note")
        .text("Each row is the question within that trait that most " +
              "distinguishes this type: average agreement for this type " +
              "vs all respondents, on a 1–5 scale.");
}



/** =========================================================
 * updateClusterMap
 * =========================================================
 * Updates colors, tooltips, legend and type panel for the
 * current view without rebuilding the SVG
 */
function updateClusterMap() {

    if (clusterMapFeatures.length ===0) {
        return;
    }

    const countryPaths = d3.select("#clustering-view")
        .selectAll(".cluster-map-country");

    countryPaths
        .attr("fill", getClusterCountryColor);

    countryPaths.select("title")
        .text(getClusterTooltipText);

    updateClusterMapLegend();
    updateClusterTypePanel();
}



/** =========================================================
 * initializeClusterMap
 * =========================================================
 * Initializes the Clustring Map visualization
 */
async function initializeClusterMap() {

    // try {

        await loadClusterMapGeography();

        createClusterMapControls();
        renderClusterMap();

        updateClusterMap();

}
