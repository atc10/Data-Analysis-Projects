
/* =========================================================
   World Map Visualization
   
   References:
   https://d3-graph-gallery.com/choropleth
   https://d3js.org/d3-geo/projection
   https://d3js.org/d3-scale/sequential
   https://d3js.org/d3-scale-chromatic/sequential
   https://github.com/datasets/geo-countries   (world.geojson)
   ========================================================= */


const MAP_TRAITS = [
    {
        key: "avg_extraversion",
        label: "Extraversion"
    },
    {
        key: "avg_emotional_stability",
        label: "Emotional Stability"
    },
    {
        key: "avg_agreeableness",
        label: "Agreeableness"
    },
    {
        key: "avg_conscientiousness",
        label: "Conscientiousness"
    },
    {
        key: "avg_openness",
        label: "Openness"
    }
];


//Map State

const mapState = {

    // Personality trait currently displayed
    selectedTrait: "avg_extraversion",

    // Exclude countries with fewer respondents
    minimumRespondents: 100,

    // Country selected for detailed examination
    selectedCountry: null

};

// Geographic features loaded from world.geojson
let worldMapFeatures = [];

// Lookup of personality data by ISO two-letter country code
let mapCountryLookup = new Map();

//references used for map zooming
let worldMapSvg = null;
let worldMapZoomBehavior = null;



/** =========================================================
 * getEligibleMapCountries
 * =========================================================
 * Returns eligible countries for the current map settings
 *
 * @returns {Array<Object>} Eligible country records
 */
function getEligibleMapCountries() {

    return BigFiveData.countryTraits.filter(country =>

        country.respondent_count >= mapState.minimumRespondents &&

        Number.isFinite(country[mapState.selectedTrait])

    );

}


/* =========================================================
world.geojson file was saved from here: 
https://github.com/datasets/geo-countries
https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson

========================================================= */

/** =========================================================
 * Geographic identifiers that differ from our survey
 * dataset's two-letter country codes - Specifically Taiwan
 * getCountryCode
 */
const geographicCodeOverrides = {
    "CN-TW": "TW"
};

/**=========================================================
 * getCountryCode
 * =========================================================
 * Returns the compatible country code for a geographic feature
 *
 * @param {Object} feature - GeoJSON country feature.
 * @returns {string|undefined} Country code
 */
const getCountryCode = feature => {

    const geographicCode =
        feature.properties?.["ISO3166-1-Alpha-2"];

    return geographicCodeOverrides[geographicCode]
        ?? geographicCode;

};



/** =========================================================
 * loadWorldMapGeography
 * ========================================================= 
 * Loads country boundaries and builds a lookup of
 * personality records using ISO two-letter country codes
 */
async function loadWorldMapGeography() {

    const geography = await d3.json("data/world.geojson");

    if (!geography || geography.type !== "FeatureCollection") {
        throw new Error("Invalid World Map GeoJSON file.");
    }

    worldMapFeatures = geography.features;

    // Build a lookup from the existing shared personality data
    mapCountryLookup = new Map(
        BigFiveData.countryTraits.map(country => [
            country.country_code,
            country
        ])
    );



    const geographicCodes = new Set(
        worldMapFeatures
            .map(getCountryCode)
            .filter(code => /^[A-Z]{2}$/.test(code))
    );

    // Identify personality records that cannot be mapped.
    const unmatchedCountries = BigFiveData.countryTraits
        .filter(country => !geographicCodes.has(country.country_code))
        .map(country => ({
            code: country.country_code,
            name: country.country_name,
            respondents: country.respondent_count
        }));

    const matchedCount =
        BigFiveData.countryTraits.length - unmatchedCountries.length;

    console.log("World Map geographic features:", worldMapFeatures.length);

    console.log(
        "Personality countries matched:",
        matchedCount,
        "of",
        BigFiveData.countryTraits.length
    );

    console.table(unmatchedCountries);
}


/** 
 * Maps average personality scores to a sequential color
 *
 * The fixed domain corresponds to the questionnaire's
 * possible average scores (1 through 5).
 * 
 * https://d3js.org/d3-scale/sequential
 */
const mapColorScale = d3.scaleSequential()
    .domain([1, 5])
    .interpolator(d3.interpolateBlues);



/**
 * Stores observed score ranges for each personality trait
 * 
 * the baseline uses countries with at least 100 respondents
 */
const mapTraitScoreRanges = new Map();


/** =========================================================
 * initializeMapTraitScoreRanges
 * =========================================================
 * Calculates the refernce color for each trait
 */

function initializeMapTraitScoreRanges() {
    const referenceCountries = BigFiveData.countryTraits.filter(
        country => country.respondent_count >= 100
    );

    MAP_TRAITS.forEach(trait => {

        const scores = referenceCountries
            .map(country => country[trait.key])
            .filter(Number.isFinite);

        const range = d3.extent(scores);

        if (range[0] === undefined ||
            range[1] === undefined ||
            range[0] === range[1]) {
            mapTraitScoreRanges.set(trait.key, [1, 5]);
            return;
        }

        mapTraitScoreRanges.set(trait.key, range);

    });
}


/** =========================================================
 * getMapCountryColor
 * =========================================================
 * Returns the fill color for a geographic feature
 *
 * Countries without eligible survey data are gray
 *
 * @param {Object} feature - GeoJSON country feature
 * @returns {string} CSS color
 */
function getMapCountryColor(feature) {

    const countryCode = getCountryCode(feature);

    const country = mapCountryLookup.get(countryCode);

    // No matching survey data
    if (!country) {
        return "#d9dee5";
    }

    // Not enough respondents for the current threshold
    if (country.respondent_count < mapState.minimumRespondents) {
        return "#d9dee5";
    }

    const score = country[mapState.selectedTrait];

    // Missing or invalid trait score
    if (!Number.isFinite(score)) {
        return "#d9dee5";
    }

    return mapColorScale(score);

}


/** =========================================================
 * renderWorldMap
 * =========================================================
 * Draws the geographic boundaries of the world map
 */
function renderWorldMap() {

    const container = d3.select("#map-view");


    // SVG dimensions
    const width = 960;
    const height = 520;

    const svg = container
        .append("svg")
        .attr("class", "world-map-svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet")
        .attr("role", "img")
        .attr("aria-label", "World map showing country boundaries");

    // Natural Earth projection 
    const projection = d3.geoNaturalEarth1()
        .fitExtent(
            [[20, 20], [width - 20, height - 90]],
            {
                type: "FeatureCollection",
                features: worldMapFeatures
            }
        );

    const pathGenerator = d3.geoPath(projection);

    // Geographic layer that will move and scale during zoom
    const mapLayer = svg.append("g")
        .attr("class", "world-map-countries");

    // Draw country paths inside the zoomable layer
    const countryPaths = mapLayer
        .selectAll("path")
        .data(worldMapFeatures)
        .join("path")
        .attr("class", "world-map-country")
        .attr("d", pathGenerator)
        .attr("fill", getMapCountryColor)
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 0.6);

    // Add SVG tooltip to each country
    countryPaths.append("title")
        .text(getWorldMapTooltipText);

    // open the country detail panel when country is clicked
    countryPaths.on("click", (event, feature) => {
        // don't treat drag/pan as a click
        if (event.defaultPrevented) {
            return;
        }

        selectWorldMapCountry(feature);
    });

    /*---------------------------------------
    Zoom and Pan behavior

    https://d3js.org/d3-zoom
    https://observablehq.com/@d3/zoom-to-bounding-box
    -----------------------------------------*/

    //Configure zoom limites and pointer interactions
    worldMapZoomBehavior = d3.zoom()
        .scaleExtent([1, 8])

        //define viewport used by zoom behavior
        .extent([
            [0, 0],
            [width, height]
        ])

        //restrict panning to the map view region
        .translateExtent([
            [0, 0],
            [width, height - 70]
        ])


        .on("zoom", event => {

            // Move and scale the map layer only
            mapLayer.attr("transform", event.transform);

        });

    worldMapSvg = svg;

    // Attach zoom and pan to the SVG.
    worldMapSvg.call(worldMapZoomBehavior);
}

/** ============================================
 * createWorldMapControls
 * ============================================
 * Selection controls for personality trait and min respondent count
 */
function createWorldMapControls() {
    const container = d3.select("#map-view");

    const controls = container
        .append("div")
        .attr("class", "ranking-controls world-map-controls");

    //personality trait selector
    const traitGroup = controls
        .append("div")
        .attr("class", "ranking-control-group")

    traitGroup
        .append("label")
        .attr("for", "map-trait-select")
        .text("Personality Trait");

    traitGroup
        .append("select")
        .attr("id", "map-trait-select")
        .selectAll("option")
        .data(MAP_TRAITS)
        .join("option")
        .attr("value", trait => trait.key)
        .text(trait => trait.label);

    //min respondent selector
    const respondentGroup = controls
        .append("div")
        .attr("class", "ranking-control-group")


    respondentGroup
        .append("label")
        .attr("for", "map-respondents-select")
        .text("Minimum Respondents");

    respondentGroup
        .append("select")
        .attr("id", "map-respondents-select")
        .selectAll("option")
        .data([0, 30, 100, 500, 1000])
        .join("option")
        .attr("value", count => count)
        .text(count => count === 0 ? "All Countries" : count);




    /* ---------------------------------------------------------
     Zoom Navigation Controls
    --------------------------------------------------------- */
    // https://d3js.org/d3-transition
    // https://d3js.org/d3-zoom#zoom_transform



    // Group the navigation buttons together
    const zoomGroup = controls
        .append("div")
        .attr("class", "ranking-control-group world-map-zoom-controls");

    zoomGroup
        .append("label")
        .text("Map Navigation");

    // Zoom in by a factor of 1.5
    zoomGroup
        .append("button")
        .attr("type", "button")
        .attr("class", "world-map-zoom-button")
        .attr("aria-label", "Zoom in")
        .text("+")
        .on("click", () => {

            worldMapSvg
                .transition()
                .duration(250)
                .call(worldMapZoomBehavior.scaleBy, 1.5);

        });

    // Zoom out by a factor of 1.5
    zoomGroup
        .append("button")
        .attr("type", "button")
        .attr("class", "world-map-zoom-button")
        .attr("aria-label", "Zoom out")
        .text("−")
        .on("click", () => {

            worldMapSvg
                .transition()
                .duration(250)
                .call(worldMapZoomBehavior.scaleBy, 1 / 1.5);

        });

    // Restore the original map position and scale.
    zoomGroup
        .append("button")
        .attr("type", "button")
        .attr("class", "world-map-zoom-button")
        .attr("aria-label", "Reset map view")
        .text("Reset")
        .on("click", () => {

            worldMapSvg
                .transition()
                .duration(350)
                .call(
                    worldMapZoomBehavior.transform,
                    d3.zoomIdentity
                );

        });

    //initialize controls using current map state
    controls.select("#map-trait-select")
        .property("value", mapState.selectedTrait);

    controls.select("#map-respondents-select")
        .property("value", mapState.minimumRespondents);

    /* ---------------------------------------------------------
     Map Control Event Handlers
     --------------------------------------------------------- */

    // selected personality trait
    controls.select("#map-trait-select")
        .on("change", function () {

            mapState.selectedTrait = this.value;

            updateWorldMap();

        });

    // minimum respondent threshold
    controls.select("#map-respondents-select")
        .on("change", function () {

            mapState.minimumRespondents = Number(this.value);

            updateWorldMap();

        });
}


/** ===========================================
 * createWorldMapLegend
 * ===========================================
 * Creates a continuous color legend for the Map
 * 
 * Uses fixed 1-5 scale for the country coloring
 */

function createWorldMapLegend() {
    const svg = d3.select("#map-view")
        .select(".world-map-svg");

    const legendWidth = 240;
    const legendHeight = 12;

    const legendX = 360;
    const legendY = 480;

    //defined gradient
    const defs = svg.append("defs");

    const gradient = defs.append("linearGradient")
        .attr("id", "world-map-color-gradient")
        .attr("x1", "0%")
        .attr("x2", "100%")
        .attr("y1", "0%")
        .attr("y2", "0%");

    //sample the same color used for the coutry fill
    d3.range(0, 101).forEach(step => {
        const fraction = step / 100;
        const score = 1 + fraction * 4;

        gradient.append("stop")
            .attr("offset", `${step}%`)
            .attr("stop-color", mapColorScale(score));
    });

    const legend = svg.append("g")
        .attr("class", "world-map-legend")
        .attr("transform", `translate(${legendX}, ${legendY})`);

    //legend title
    legend.append("text")
        .attr("x", legendWidth / 2)
        .attr("y", -12)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .attr("fill", "currentColor")
        .text("Relative Average Personality Score");

    //gradient bar
    legend.append("rect")
        .attr("width", legendWidth)
        .attr("height", legendHeight)
        .attr("fill", "url(#world-map-color-gradient)");

    //score labels
    //const labelValues = [1, 2, 3, 4, 5];  // 1-5 scale

    const labelValues = [0, 0.25, 0.5, 0.75, 1]; //Five evenly spaced positions on the gradient

    legend.selectAll(".world-map-legend-label")
        .data(labelValues)
        .join("text")
        .attr("class", "world-map-legend-label")
        //.attr("x", score => (score - 1) / 4 * legendWidth)  // for 1-5 scale
        .attr("x", fraction => fraction * legendWidth)
        .attr("y", legendHeight + 17)
        .attr("text-anchor", "middle")
        .attr("font-size", 11)
        .attr("fill", "currentColor")
        .text(fraction => {
            const [minimum, maximum] =
                mapTraitScoreRanges.get(mapState.selectedTrait);

            return (minimum + fraction * (maximum - minimum)).toFixed(3);
        });
    //.text(score => score.toFixed(1));
}


/** ===========================================
 *  getWorldMapTooltipText
 * ===========================================
 * Builds tooltip text for a country
 * 
 * Uses the personality trait and respondent threshold.
 * 
 * javascript template strings
    https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals
 */

function getWorldMapTooltipText(feature) {

    const countryCode = getCountryCode(feature);
    const country = mapCountryLookup.get(countryCode);

    const countryName =
        country?.country_name ??
        feature.properties?.name ??
        "Unknown Country";

    if (!country) {
        return `${countryName}\nNo data available`;
    }

    if (country.respondent_count < mapState.minimumRespondents) {
        return `${countryName}\nInsufficient respondents (${country.respondent_count.toLocaleString()})`;
    }

    const score = country[mapState.selectedTrait];

    if (!Number.isFinite(score)) {
        return `${countryName}\nNo valid score available`;
    }

    const trait = MAP_TRAITS.find(
        item => item.key === mapState.selectedTrait
    );

    return [
        countryName,
        `${trait.label}: ${score.toFixed(3)}`,
        `Respondents: ${country.respondent_count.toLocaleString()}`
    ].join("\n");
}


/** ===========================================
 * selectWorldMapCountry
 * ===========================================
 * Handles selecting an country on the map
 * 
 * Opens the country details modal popup only 
 * when the country has sufficient respondents
 * 
 * @param {Object} feature - Clicked GeoJSON country
 */

function selectWorldMapCountry(feature) {
    const countryCode = getCountryCode(feature);
    const country = mapCountryLookup.get(countryCode);

    //do not open details for countries without data
    if (!country) {
        return;
    }

    // do not open details for country with respondent count less than selected min value
    if (country.respondent_count < mapState.minimumRespondents) {
        return;
    }

    //Require at least on valid personality trait score
    const hasValidScores = MAP_TRAITS.some(
        trait => Number.isFinite(country[trait.key])
    );

    if (!hasValidScores) {
        return;
    }

    //keep selected country
    mapState.selectedCountry = countryCode;

    //Highlight the selected country
    updateWorldMapSelection();

    //display country details
    showWorldMapCountryProfile(country);
}


/** ===========================================
 * updateWorldMapSelection
 * ===========================================
 * Highlights the currently selected country with an orange border
 * 
 */
function updateWorldMapSelection() {

    d3.select("#map-view")
        .selectAll(".world-map-country")
        .style("stroke", feature => {

            const countryCode = getCountryCode(feature)
            return countryCode === mapState.selectedCountry ? "#e67e22" : "#ffffff";

        })
        .style("stroke-width", feature => {
            const countryCode = getCountryCode(feature);
            return countryCode === mapState.selectedCountry ? 2.5 : 0.6;
        });
}



/** ===========================================
 * isWorldMapCountrySelectable
 * ===========================================
 * Determine whether a country can display a personality profile
 * under the current threshold selections
 * 
 * @param {Object} featur - GeoJSON country feature
 * @returns {boolean} whether the country is selectable
 */
function isWorldMapCountrySelectable(feature) {

    const countryCode = getCountryCode(feature);
    const country = mapCountryLookup.get(countryCode);

    if (!country) {
        return false;
    }

    if (country.respondent_count < mapState.minimumRespondents) {
        return false;
    }

    return MAP_TRAITS.some(
        trait => Number.isFinite(country[trait.key])
    );
}



/** ===========================================
 * updateWorldMap
 * ===========================================
 * Updates the map using the current selections
 */
function updateWorldMap() {

    if (worldMapFeatures.length === 0) {
        return;
    }

    //Apply the reference score range for the selected trait
    //Ranges do not change with the respondent filter

    const [minimum, maximum] = mapTraitScoreRanges.get(mapState.selectedTrait);

    mapColorScale.domain([minimum, maximum]);

    //update the fige legend labels to match the active scale
    d3.select("#map-view")
        .selectAll(".world-map-legend-label")
        .text(fraction =>
            (minimum + fraction * (maximum - minimum)).toFixed(3)
        );

    //Clear the selection if the country no longer satisfies the current respondent threshold
    if (mapState.selectedCountry !== null) {
        const selectedCountry = mapCountryLookup.get(
            mapState.selectedCountry
        );

        const stillEligible = selectedCountry &&
            selectedCountry.respondent_count >= mapState.minimumRespondents &&
            MAP_TRAITS.some(
                trait => Number.isFinite(selectedCountry[trait.key])
            );

        if (!stillEligible) {
            mapState.selectedCountry = null;
        }
    }

    // Update existing country colors without rebuilding the SVG
    d3.select("#map-view")
        .selectAll(".world-map-country")
        .attr("fill", getMapCountryColor)
        //https://d3js.org/d3-selection/modifying#selection_classed
        .classed(
            "world-map-country-selectable",
            isWorldMapCountrySelectable
        );

    // Keep tooltip values synchronized with the controls
    d3.select("#map-view")
        .selectAll(".world-map-country title")
        .text(getWorldMapTooltipText);


    updateWorldMapSelection();

}


/** =========================================================
 * initializeWorldMap
 * =========================================================
 * Initializes the World Map visualization
 */
async function initializeWorldMap() {

    try {

        await loadWorldMapGeography();
        initializeMapTraitScoreRanges();

        createWorldMapControls();
        renderWorldMap();
        createWorldMapLegend();
        initializeWorldMapModal();

        updateWorldMap();

    } catch (error) {

        console.error(
            "Unable to initialize World Map:",
            error
        );

    }

}
