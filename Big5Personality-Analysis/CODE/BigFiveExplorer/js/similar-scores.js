
/* =========================================================
Highlight Similar Trait Scores with Different Question Answers
========================================================= */

/**
 * Maps personality traits to their country-level score
 * columns and questionnaire trait identifiers
 */
const SIMILARITY_TRAITS = [
    {
        key: "avg_extraversion",
        code: "EXT",
        label: "Extraversion"
    },
    {
        key: "avg_emotional_stability",
        code: "EST",
        label: "Emotional Stability"
    },
    {
        key: "avg_agreeableness",
        code: "AGR",
        label: "Agreeableness"
    },
    {
        key: "avg_conscientiousness",
        code: "CSN",
        label: "Conscientiousness"
    },
    {
        key: "avg_openness",
        code: "OPN",
        label: "Openness"
    }
];



/**
 * Stores the user-selected comparison settings
 */
const similarityState = {
    referenceCountry: null,
    selectedTrait: "avg_extraversion",
    maximumTraitDifference: 0.10,
    minimumRespondents: 100

};


// Question Response Lookup

/** =========================================================
 * getCountryTraitItems
 * =========================================================
 * Retrieves the scored question averages for one country
 * and one personality trait
 *
 * @param {string} countryCode - Country identifier
 * @param {string} traitCode - Questionnaire trait code
 * @returns {Array<Object>} Question records in item order
 */
function getCountryTraitItems(countryCode, traitCode) {

    return BigFiveData.countryItems
        .filter(item =>
            item.country_code === countryCode &&
            item.trait_code === traitCode &&
            Number.isFinite(item.avg_scored_response)
        )
        .sort((a, b) => a.question_num - b.question_num);

}


/** =========================================================
 * calculateItemDifferences
 * =========================================================
 * Compares two countries using their scored responses
 * to the ten questions associated with a personality trait.
 *
 * @param {string} referenceCode - Reference country code
 * @param {string} comparisonCode - Comparison country code
 * @param {string} traitCode - Questionnaire trait identifier
 * @returns {Object|null} Difference metrics or null
 */
function calculateItemDifferences(
    referenceCode,
    comparisonCode,
    traitCode
) {

    const referenceItems = getCountryTraitItems(
        referenceCode,
        traitCode
    );

    const comparisonItems = getCountryTraitItems(
        comparisonCode,
        traitCode
    );

    // A complete comparison requires all ten questions
    if (referenceItems.length !== 10 ||
        comparisonItems.length !== 10) {

        return null;
    }

    const comparisonLookup = new Map(
        comparisonItems.map(item => [item.question_code, item])
    );

    const itemDifferences = [];

    referenceItems.forEach(referenceItem => {

        const comparisonItem =
            comparisonLookup.get(referenceItem.question_code);

        if (!comparisonItem) {
            return;
        }

        const difference = Math.abs(
            referenceItem.avg_scored_response -
            comparisonItem.avg_scored_response
        );

        itemDifferences.push({
            questionCode: referenceItem.question_code,
            questionText: referenceItem.question_text,
            // Indicates whether the original questionnaire item was reverse-keyed
            isReverse: referenceItem.is_reverse === true || String(referenceItem.is_reverse).toLowerCase() === "true",
            referenceAverage: referenceItem.avg_scored_response,
            comparisonAverage: comparisonItem.avg_scored_response,
            absoluteDifference: difference
        });

    });

    if (itemDifferences.length !== 10) {
        return null;
    }

    const meanAbsoluteDifference = d3.mean(
        itemDifferences,
        item => item.absoluteDifference
    );

    const largestDifference = itemDifferences.reduce(
        (largest, current) =>
            current.absoluteDifference > largest.absoluteDifference
                ? current
                : largest
    );

    return {
        meanAbsoluteDifference,
        largestDifference,
        itemDifferences
    };

}



/** =========================================================
 * findSimilarScoreCountries
 * =========================================================
 * Finds countries with similar overall trait averages,
 * then ranks them by differences in their individual
 * questionnaire responses.
 *
 * @returns {Array<Object>} Matching countries, ranked by
 *                           question-level difference.
 */
function findSimilarScoreCountries() {

    const trait = SIMILARITY_TRAITS.find(
        item => item.key === similarityState.selectedTrait
    );

    const referenceCountry = BigFiveData.countryTraits.find(
        country =>
            country.country_code === similarityState.referenceCountry
    );

    if (!trait || !referenceCountry) {
        return [];
    }

    // Do not compare countries with insufficient samples
    if (referenceCountry.respondent_count < similarityState.minimumRespondents) {

        return [];
    }

    const results = [];

    BigFiveData.countryTraits.forEach(country => {

        // Exclude the reference country and small samples
        if (country.country_code === referenceCountry.country_code ||
            country.respondent_count <
            similarityState.minimumRespondents) {

            return;
        }

        const traitDifference = Math.abs(
            referenceCountry[trait.key] - country[trait.key]
        );

        // Retain only countries with similar overall scores
        if (!Number.isFinite(traitDifference) ||
            traitDifference > similarityState.maximumTraitDifference) {

            return;
        }

        const itemComparison = calculateItemDifferences(
            referenceCountry.country_code,
            country.country_code,
            trait.code
        );

        if (!itemComparison) {
            return;
        }

        results.push({
            countryCode: country.country_code,
            countryName: country.country_name,
            respondentCount: country.respondent_count,
            traitAverage: country[trait.key],
            traitDifference,
            ...itemComparison
        });

    });

    // Largest questionnaire-level differences first
    results.sort(
        (a, b) =>
            b.meanAbsoluteDifference - a.meanAbsoluteDifference
    );

    return results;

}


// User Interface Controls

/** =========================================================
 * createSimilarityControls
 * =========================================================
 * Creates the controls for exploring countries with
 * similar aggregate scores but different item responses
 */
function createSimilarityControls() {

    const container = d3.select("#similar-view");

    const controls = container
        .append("div")
        .attr("class", "ranking-controls");


    /* -----------------------------------------------------
     Reference Country
    ----------------------------------------------------- */

    const countryGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    countryGroup
        .append("label")
        .attr("for", "similar-country")
        .text("Reference Country");

    const countrySelect = countryGroup
        .append("select")
        .attr("id", "similar-country");

    const eligibleCountries = BigFiveData.countryTraits
        .filter(country =>
            country.respondent_count >=
            similarityState.minimumRespondents
        )
        .sort((a, b) =>
            a.country_name.localeCompare(b.country_name)
        );

    // Select a reference country if none has been selected
    if (!similarityState.referenceCountry ||
        !eligibleCountries.some(country =>
            country.country_code === similarityState.referenceCountry
        )) {

        similarityState.referenceCountry =
            eligibleCountries.length > 0
                ? eligibleCountries[0].country_code
                : null;
    }

    countrySelect
        .selectAll("option")
        .data(eligibleCountries)
        .join("option")
        .attr("value", country => country.country_code)
        .text(country => country.country_name);

    countrySelect.property(
        "value",
        similarityState.referenceCountry
    );

    countrySelect.on("change", function () {

        similarityState.referenceCountry = this.value;
        updateSimilarScores();

    });


    /* -----------------------------------------------------
     Personality Trait
    ----------------------------------------------------- */

    const traitGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    traitGroup
        .append("label")
        .attr("for", "similar-trait")
        .text("Personality Trait");

    const traitSelect = traitGroup
        .append("select")
        .attr("id", "similar-trait");

    traitSelect
        .selectAll("option")
        .data(SIMILARITY_TRAITS)
        .join("option")
        .attr("value", trait => trait.key)
        .text(trait => trait.label);

    traitSelect.property(
        "value",
        similarityState.selectedTrait
    );

    traitSelect.on("change", function () {

        similarityState.selectedTrait = this.value;
        updateSimilarScores();

    });


    /* -----------------------------------------------------
     Maximum Aggregate Score Difference
    ----------------------------------------------------- */

    const differenceGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    differenceGroup
        .append("label")
        .attr("for", "similar-threshold")
        .text("Maximum Overall Score Difference");

    const differenceSelect = differenceGroup
        .append("select")
        .attr("id", "similar-threshold");

    const differenceOptions = [
        0.02, 0.05, 0.10, 0.15, 0.20, 0.30
    ];

    differenceSelect
        .selectAll("option")
        .data(differenceOptions)
        .join("option")
        .attr("value", value => value)
        .text(value => value.toFixed(2));

    differenceSelect.property(
        "value",
        similarityState.maximumTraitDifference
    );

    differenceSelect.on("change", function () {

        similarityState.maximumTraitDifference =
            Number(this.value);

        updateSimilarScores();

    });


    /* -----------------------------------------------------
     Minimum Respondent Count
    ----------------------------------------------------- */

    const countGroup = controls
        .append("div")
        .attr("class", "ranking-control-group");

    countGroup
        .append("label")
        .attr("for", "similar-minimum")
        .text("Minimum Respondents");

    const countSelect = countGroup
        .append("select")
        .attr("id", "similar-minimum");

    const countOptions = [
        100, 500, 1000, 5000, 10000
    ];

    countSelect
        .selectAll("option")
        .data(countOptions)
        .join("option")
        .attr("value", count => count)
        .text(count => count.toLocaleString());

    countSelect.property(
        "value",
        similarityState.minimumRespondents
    );

    countSelect.on("change", function () {

        similarityState.minimumRespondents =
            Number(this.value);

        // Refresh reference countries to enforce the threshold
        updateSimilarityCountryOptions();

        updateSimilarScores();

    });

}



/** =========================================================
 * updateSimilarityCountryOptions
 * =========================================================
 * Refreshes the reference-country dropdown when the
 * minimum respondent threshold changes.
 *
 * Preserves the selected country when it remains eligible
 */
function updateSimilarityCountryOptions() {

    const eligibleCountries = BigFiveData.countryTraits
        .filter(country =>
            country.respondent_count >=
            similarityState.minimumRespondents
        )
        .sort((a, b) =>
            a.country_name.localeCompare(b.country_name)
        );

    const countrySelect = d3.select("#similar-country");

    countrySelect
        .selectAll("option")
        .data(eligibleCountries)
        .join("option")
        .attr("value", country => country.country_code)
        .text(country => country.country_name);

    const selectedIsEligible = eligibleCountries.some(
        country =>
            country.country_code ===
            similarityState.referenceCountry
    );

    if (!selectedIsEligible) {

        similarityState.referenceCountry =
            eligibleCountries.length > 0
                ? eligibleCountries[0].country_code
                : null;
    }

    countrySelect.property(
        "value",
        similarityState.referenceCountry
    );

}



/** =========================================================
 * updateSimilarScores
 * =========================================================
 * Recalculates the country comparisons whenever
 * a user changes one of the controls
 */
function updateSimilarScores() {

    const results = findSimilarScoreCountries();

    console.log(
        "Similar Scores updated:",
        results.length,
        "matching countries"
    );

    // Display the updated comparison results
    renderSimilarityResults(results);

}


//Comparison Results Table

/** =========================================================
 * renderSimilarityResults
 * =========================================================
 * Displays countries with similar overall trait averages,
 * ranked by differences in their questionnaire responses
 *
 * @param {Array<Object>} results - Comparison results
 */
function renderSimilarityResults(results) {

    /* -----------------------------------------------------
     Results Container
    ----------------------------------------------------- */

    const container = d3.select("#similar-view");

    const resultsContainer = container
        .selectAll("#similar-results")
        .data([null])
        .join("div")
        .attr("id", "similar-results");

    // Clear previous results
    resultsContainer.selectAll("*").remove();


    /* -----------------------------------------------------
     Reference Country and Trait Information
    ----------------------------------------------------- */

    const referenceCountry = BigFiveData.countryTraits.find(
        country =>
            country.country_code === similarityState.referenceCountry
    );

    const selectedTrait = SIMILARITY_TRAITS.find(
        trait => trait.key === similarityState.selectedTrait
    );

    if (!referenceCountry || !selectedTrait) {

        resultsContainer
            .append("p")
            .text("No eligible reference country is available.");

        return;
    }

    resultsContainer
        .append("p")
        .attr("class", "ranking-summary")
        .text(
            `Reference: ${referenceCountry.country_name} | ` +
            `${selectedTrait.label}: ` +
            `${referenceCountry[selectedTrait.key].toFixed(3)} | ` +
            `${referenceCountry.respondent_count.toLocaleString()} respondents`
        );


    /* -----------------------------------------------------
     Comparison Summary
    ----------------------------------------------------- */

    resultsContainer
        .append("p")
        .attr("class", "similar-results-summary")
        .text(
            `${results.length} countries have an overall ` +
            `${selectedTrait.label.toLowerCase()} score within ` +
            `${similarityState.maximumTraitDifference.toFixed(2)} ` +
            `of the reference country.`
        );

    //Add note about methodology - disclaimer
    resultsContainer
        .append("p")
        .attr("class", "similar-methodology-note")
        .text(
            "Methodology: Country scores are averages from a " +
            "voluntary online personality survey. Countries are " +
            "matched using their overall average for the selected " +
            "trait and ranked by the mean absolute difference " +
            "across its ten questionnaire items. These results " +
            "are descriptive, are not nationally representative, " +
            "and do not establish statistically significant " +
            "differences between countries."
        );

    if (results.length === 0) {

        resultsContainer
            .append("p")
            .text(
                "No countries meet the selected criteria. " +
                "Try increasing the maximum overall score " +
                "difference or lowering the respondent threshold."
            );

        return;
    }


    /* -----------------------------------------------------
    Table Structure
    ----------------------------------------------------- */

    const tableContainer = resultsContainer
        .append("div")
        .attr("class", "similar-table-container");

    const table = tableContainer
        .append("table")
        .attr("class", "similar-results-table");

    const columns = [
        { key: "countryName", label: "Country" },
        { key: "respondentCount", label: "Respondents" },
        { key: "traitAverage", label: "Overall Score" },
        { key: "traitDifference", label: "Overall Difference" },
        {
            key: "meanAbsoluteDifference",
            label: "Average Question Difference"
        },
        {
            key: "largestDifference",
            label: "Largest Question Difference"
        }
    ];

    table
        .append("thead")
        .append("tr")
        .selectAll("th")
        .data(columns)
        .join("th")
        .text(column => column.label);


    /* -----------------------------------------------------
    Table Rows
    ----------------------------------------------------- */

    const rows = table
        .append("tbody")
        .selectAll("tr")
        .data(results)
        .join("tr")
        .attr("class", "similar-comparison-row")
        .attr("tabindex", 0)
        .attr("role", "button")
        .attr("aria-label", country =>
            `Compare ${country.countryName} with the reference country`
        )
        .on("click", function (event, country) {

            // Open the question-level comparison modal.
            openComparisonModal(country);

        })
        .on("keydown", function (event, country) {

            // Allow keyboard users to open the comparison.
            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();
                openComparisonModal(country);

            }

        });

    rows.each(function (country) {

        const row = d3.select(this);

        row.append("td")
            .text(country.countryName);

        row.append("td")
            .text(country.respondentCount.toLocaleString());

        row.append("td")
            .text(country.traitAverage.toFixed(3));

        row.append("td")
            .text(country.traitDifference.toFixed(3));

        row.append("td")
            .text(country.meanAbsoluteDifference.toFixed(3));

        row.append("td")
            .text(
                `${country.largestDifference.questionCode}: ` +
                country.largestDifference.absoluteDifference.toFixed(3)
            );

    });

}



/** =========================================================
 * initializeSimilarScores
 * =========================================================
 * Initializes the Similar Scores tab
 */
function initializeSimilarScores() {

    createSimilarityControls();

    updateSimilarScores();

}
