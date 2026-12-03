
/* =========================================================
Country Trait Rankings
Big Five Traits(Extraversion,Emotional Stability, Agreeableness, Conscientiousness, Openess)
========================================================= */

/**
 * Maps trait identifiers to their display labels and
 * corresponding columns in country_traits.csv.
 */
const RANKING_TRAITS = [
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



/**
 * Default selection options
 */
const rankingState = {

    selectedTrait: "avg_extraversion",
    minimumRespondents: 100,
    sortDescending: true,
    displayLimit: 20

};

//DATA PREP

/** =========================================================
 * prepareCountryRankings
 * =========================================================
 * Filters countries by respondent count and sorts them
 * according to the selected Big Five trait
 *
 * Countries with missing trait averages are excluded
 *
 * @param {Array<Object>} countries - Country trait records
 * @param {string} traitColumn - CSV column to rank
 * @param {number} minimumRespondents - Minimum sample size
 * @param {boolean} descending - Sort highest to lowest
 * @returns {Array<Object>} Filtered, sorted country records
 */
function prepareCountryRankings(
    countries,
    traitColumn,
    minimumRespondents,
    descending = true
) {

    const eligibleCountries = countries.filter(country => {

        return (
            country.respondent_count >= minimumRespondents &&
            Number.isFinite(country[traitColumn])
        );

    });

    eligibleCountries.sort((countryA, countryB) => {

        const difference =
            countryA[traitColumn] - countryB[traitColumn];

        return descending ? -difference : difference;

    });

    return eligibleCountries;
}



// USER INTERFACE CONTROLS

/** =========================================================
 * createRankingControls
 * =========================================================
 * Creates the controls for the Country Rankings tab.
 *
 * The controls update rankingState and recalculate
 * the rankings whenever the user changes a selection.
 */
function createRankingControls() {

    const container = d3.select("#rankings-view");

    // Dedicated container for ui controls
    const controls = container
        .append("div")
        .attr("class", "ranking-controls");


    /* -----------------------------------------------------
     Personality Trait Selector
    ----------------------------------------------------- */

    const traitGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    traitGroup
        .append("label")
        .attr("for", "ranking-trait")
        .text("Personality Trait");

    const traitSelect = traitGroup
        .append("select")
        .attr("id", "ranking-trait");

    traitSelect
        .selectAll("option")
        .data(RANKING_TRAITS)
        .join("option")
        .attr("value", trait => trait.key)
        .text(trait => trait.label);

    traitSelect.property("value", rankingState.selectedTrait);

    traitSelect.on("change", function () {

        rankingState.selectedTrait = this.value;
        updateCountryRankings();

    });


    /* -----------------------------------------------------
     Minimum Respondent Count
    ----------------------------------------------------- */

    const countGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    countGroup
        .append("label")
        .attr("for", "ranking-minimum")
        .text("Minimum Respondents");

    const countSelect = countGroup
        .append("select")
        .attr("id", "ranking-minimum");

    const respondentOptions = [
        0, 100, 500, 1000, 5000, 10000
    ];

    countSelect
        .selectAll("option")
        .data(respondentOptions)
        .join("option")
        .attr("value", count => count)
        .text(count => count.toLocaleString());

    countSelect.property(
        "value",
        rankingState.minimumRespondents
    );

    countSelect.on("change", function () {

        rankingState.minimumRespondents = Number(this.value);
        updateCountryRankings();

    });


    /* -----------------------------------------------------
     Sort Order
    ----------------------------------------------------- */

    const sortGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    sortGroup
        .append("label")
        .attr("for", "ranking-sort")
        .text("Sort Order");

    const sortSelect = sortGroup
        .append("select")
        .attr("id", "ranking-sort");

    const sortOptions = [
        { value: "descending", label: "Highest First" },
        { value: "ascending", label: "Lowest First" }
    ];

    sortSelect
        .selectAll("option")
        .data(sortOptions)
        .join("option")
        .attr("value", option => option.value)
        .text(option => option.label);

    sortSelect.property(
        "value",
        rankingState.sortDescending
            ? "descending"
            : "ascending"
    );

    sortSelect.on("change", function () {

        rankingState.sortDescending =
            this.value === "descending";

        updateCountryRankings();

    });

    /* -----------------------------------------------------
     Number of Countries to Display
    ----------------------------------------------------- */

    const limitGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    limitGroup
        .append("label")
        .attr("for", "ranking-limit")
        .text("Countries to Display");

    const limitSelect = limitGroup
        .append("select")
        .attr("id", "ranking-limit");

    const limitOptions = [
        { value: 20, label: "Top 20" },
        { value: 50, label: "Top 50" },
        { value: 0, label: "All Countries" }
    ];

    limitSelect
        .selectAll("option")
        .data(limitOptions)
        .join("option")
        .attr("value", option => option.value)
        .text(option => option.label);

    limitSelect.property("value", rankingState.displayLimit);

    limitSelect.on("change", function () {

        rankingState.displayLimit = Number(this.value);

        updateCountryRankings();

    });
}


//HORIZONTAL BAR CHART

/** =========================================================
 *  renderCountryRankings
 * =========================================================
 * Country ranking chart
 *
 * @param {Array<Object>} countries - Countries to display.
 * @param {number} totalEligible - Total countries meeting the filters.
 */

function renderCountryRankings(countries, totalEligible) {

    // Remove any previous chart
    d3.select("#ranking-chart").remove();

    const container = d3.select("#rankings-view");

    /* -----------------------------------------------------
     Chart Container and Empty State
    ----------------------------------------------------- */

    const chartContainer = container
        .append("div")
        .attr("id", "ranking-chart");

    if (countries.length === 0) {

        chartContainer
            .append("p")
            .text("No countries meet the selected criteria.");

        return;
    }

    const selectedTrait = RANKING_TRAITS.find(
        trait => trait.key === rankingState.selectedTrait
    );


    //Ranking Summary
    chartContainer
        .append("p")
        .attr("class", "ranking-summary")
        .text(
            `Showing ${countries.length} of ${totalEligible} ` +
            `eligible countries ranked by ${selectedTrait.label}`
        );

    /* -----------------------------------------------------
     Chart Dimensions
    ----------------------------------------------------- */

    const margin = {
        top: 20,
        right: 140,
        bottom: 45,
        left: 170
    };

    const rowHeight = 27;
    const width = 1000;

    const height =
        margin.top +
        margin.bottom +
        countries.length * rowHeight;

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = chartContainer
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("height", height)
        .attr("preserveAspectRatio", "xMinYMin meet")
        .attr("role", "img")
        .attr(
            "aria-label",
            `Country rankings for ${selectedTrait.label}`
        );

    const chart = svg
        .append("g")
        .attr(
            "transform",
            `translate(${margin.left},${margin.top})`
        );

    /* -----------------------------------------------------
     Scales
    ----------------------------------------------------- */

    // All Big Five trait averages use the 1–5 scale
    const xScale = d3.scaleLinear()
        .domain([1, 5])
        .range([0, innerWidth]);

    const yScale = d3.scaleBand()
        .domain(countries.map(country => country.country_code))
        .range([0, innerHeight])
        .padding(0.2);

    /* -----------------------------------------------------
     Axes
    ----------------------------------------------------- */

    chart
        .append("g")
        .attr("class", "ranking-x-axis")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(
            d3.axisBottom(xScale)
                .tickValues([1, 2, 3, 4, 5])
        );

    chart
        .append("g")
        .attr("class", "ranking-y-axis")
        .call(
            d3.axisLeft(yScale)
                .tickSize(0)
                .tickFormat(countryCode => {

                    const country = countries.find(
                        item => item.country_code === countryCode
                    );

                    return country ? country.country_name : countryCode;

                })
        );

    /* -----------------------------------------------------
     Country Bars
    ----------------------------------------------------- */

    chart
        .selectAll(".ranking-bar")
        .data(countries)
        .join("rect")
        .attr("class", "ranking-bar")
        .attr("x", xScale(1))
        .attr("y", country => yScale(country.country_code))
        .attr(
            "width",
            country => xScale(country[rankingState.selectedTrait]) - xScale(1)
        )
        .attr("height", yScale.bandwidth())
        .attr("fill", "#356b9b");

    /* -----------------------------------------------------
     Trait Average and Respondent Labels
    ----------------------------------------------------- */

    chart
        .selectAll(".ranking-value")
        .data(countries)
        .join("text")
        .attr("class", "ranking-value")
        .attr(
            "x",
            country => xScale(country[rankingState.selectedTrait]) + 8
        )
        .attr(
            "y",
            country =>
                yScale(country.country_code) +
                yScale.bandwidth() / 2
        )
        .attr("dominant-baseline", "middle")
        .text(country => {

            const score =
                country[rankingState.selectedTrait].toFixed(3);

            const count =
                country.respondent_count.toLocaleString();

            return `${score} (n=${count})`;

        });

    /* -----------------------------------------------------
     X-Axis Label
    ----------------------------------------------------- */

    svg
        .append("text")
        .attr("class", "ranking-axis-label")
        .attr("x", margin.left + innerWidth / 2)
        .attr("y", height - 5)
        .attr("text-anchor", "middle")
        .text("Average Trait Score (1–5)");

}



/** =========================================================
 * updateCountryRankings
 * =========================================================
 * Recalculates rankings using the selected filters
 *
 * Applies the display limit after filtering and sorting
 * so that Top 20 and Top 50 reflect the correct ranking
 */
function updateCountryRankings() {

    /* -----------------------------------------------------
    6.1 — Filter and Sort All Eligible Countries
    ----------------------------------------------------- */

    const rankedCountries = prepareCountryRankings(
        BigFiveData.countryTraits,
        rankingState.selectedTrait,
        rankingState.minimumRespondents,
        rankingState.sortDescending
    );


    /* -----------------------------------------------------
     Apply Display Limit
    ----------------------------------------------------- */

    const displayedCountries =
        rankingState.displayLimit === 0
            ? rankedCountries
            : rankedCountries.slice(0, rankingState.displayLimit);


    /* -----------------------------------------------------
     Update Chart
    ----------------------------------------------------- */

    // Pass both the displayed subset and the total eligible count
    renderCountryRankings(
        displayedCountries,
        rankedCountries.length
    );

    console.log(
        "Country Rankings updated:",
        displayedCountries.length,
        "displayed of",
        rankedCountries.length,
        "eligible countries"
    );

}


/** =========================================================
 * initializeCountryRankings
 * =========================================================
 * Initializes the Country Rankings tab
 *
 * Creates controls and calculates the initial rankings
 */
function initializeCountryRankings() {

    createRankingControls();

    updateCountryRankings();

}


