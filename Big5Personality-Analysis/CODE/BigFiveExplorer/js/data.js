console.log("data.js executed successfully");
/* =========================================================
  Shared Data Management
 ========================================================= */

/**
 * Central storage for datasets used by the visualizations
 *
 * Data is loaded once during application initialization
 */
const BigFiveData = {

    countryTraits: [],
    countryItems: [],

    isLoaded: false

};


/** =========================================================
 * convertNumericColumns
 * =========================================================
 * Converts numeric values in a CSV record to JavaScript
 * numbers while preserving text fields.
 *
 * Empty numeric fields are converted to null
 *
 * @param {Object} row - A CSV record loaded 
 * @param {Array<string>} numericColumns - Numeric field names
 * @returns {Object} Converted record
 */
function convertNumericColumns(row, numericColumns) {

    const convertedRow = { ...row };

    numericColumns.forEach(column => {

        const value = row[column];

        if (value === undefined ||
            value === null ||
            value.trim() === "") {

            convertedRow[column] = null;

        } else {

            const number = Number(value);

            convertedRow[column] =
                Number.isFinite(number) ? number : null;

        }

    });

    return convertedRow;
}


/** =========================================================
 * convertNumericColumns
 * =========================================================
 * Loads country-level Big Five trait averages
 *
 * Source: data/country_traits.csv
 *
 * One record represents one country
 *
 * @returns {Promise<Array>} Country trait records
 */
async function loadCountryTraits() {

    const numericColumns = [
        "respondent_count",
        "avg_extraversion",
        "avg_emotional_stability",
        "avg_agreeableness",
        "avg_conscientiousness",
        "avg_openness"
    ];

    return d3.csv(
        "data/country_traits.csv",
        row => convertNumericColumns(row, numericColumns)
    );
}



/** =========================================================
 * loadCountryItems
 * =========================================================
 * Loads country-level questionnaire item averages
 *
 * Source: data/country_items.csv
 *
 * Each record represents one question in one country
 *
 * @returns {Promise<Array>} Country question records
 */
async function loadCountryItems() {

    const numericColumns = [
        "question_num",
        "respondent_count",
        "avg_scored_response"
    ];

    return d3.csv(
        "data/country_items.csv",
        row => convertNumericColumns(row, numericColumns)
    );
}

/**============================================================
 * loadCountryLift
 * ============================================================
 * Loads country lift values
 * 
 * Source: data/country_lift_TRIAL.csv
 */

async function loadCountryLift() {
    const numericColumns = ["n", "concentration", "top_type", "lift", "z"];

    return d3.csv("data/country_lift_TRIAL.csv", row => {
        const converted = convertNumericColumns(row, numericColumns);
        converted.significant = row.significant === "True";
        return converted;
    });
}

/** =========================================================
 * loadMapLift
 * =========================================================
 * Loads the lift of every personality type in every country
 *
 * Source: data/map_lift_TRIAL.csv
 *
 * Each record represents one type in one country
 *
 * @returns {Promise<Array>} Country type lift records
 */
async function loadMapLift() {

    const numericColumns = ["type", "lift", "z", "raw_lift"];

    return d3.csv("data/map_lift_TRIAL.csv", row => {
        const converted = convertNumericColumns(row, numericColumns);
        converted.significant = row.significant === "True";
        converted.is_top = row.is_top === "True";
        return converted;
    });
}


/** =========================================================
 * loadTypeQuestions
 * =========================================================
 * Loads the most distinctive question per trait for each
 * personality type
 *
 * Source: data/type_questions_TRIAL.csv
 *
 * Each record represents one trait question for one type
 *
 * @returns {Promise<Array>} Type question records
 */
async function loadTypeQuestions() {

    const numericColumns = ["type", "type_mean", "overall_mean", "diff"];

    return d3.csv("data/type_questions_TRIAL.csv", row => {
        const converted = convertNumericColumns(row, numericColumns);
        converted.is_reverse = row.is_reverse === "True";
        return converted;
    });
}




/** =========================================================
 * initializeBigFiveData
 * =========================================================
 * Loads the shared datasets
 *
 * Both CSV files are requested concurrently to reduce
 * initialization time
 *
 * @returns {Promise<Object>} Shared BigFiveData object.
 */
async function initializeBigFiveData() {

    console.log("Loading Big Five datasets...");

    BigFiveData.isLoaded = false;

    try {

        const [countryTraits, countryItems, countryLift, mapLift, typeQuestions] =
            await Promise.all([
                loadCountryTraits(),
                loadCountryItems(),
                loadCountryLift(),
                loadMapLift(),
                loadTypeQuestions()
            ]);

        BigFiveData.countryTraits = countryTraits;
        BigFiveData.countryItems = countryItems;
        BigFiveData.countryLift = countryLift;
        BigFiveData.mapLift = mapLift;
        BigFiveData.typeQuestions = typeQuestions;

        BigFiveData.isLoaded = true;

        console.log("Big Five datasets loaded successfully.");

        console.log(
            "Country trait records:",
            BigFiveData.countryTraits.length
        );

        console.log(
            "Country question records:",
            BigFiveData.countryItems.length
        );

        return BigFiveData;

    } catch (error) {

        console.error(
            "Unable to load Big Five datasets:",
            error
        );

        throw error;
    }
}
