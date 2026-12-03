/**
 * ==========================================
 * Question Variability
 * ==========================================
 * 
 * Ranks questionaire items by variation in there country-level avg responses
 * 
 * Each eligible country receives equal weight
 * 
 * Data Source:  BigFiveData.countryItems
 * 
 * Reference:  https://d3js.org/d3-array
 */

/** =========================================================
 * calculateQuestionVariability
 * =========================================================
 * Calculate variability stats for each question
 * 
 * @param {number} minimumRespondents
 *  Minimum respondents required per country
 * 
 * @param {Array}
 *  Question stats sorted by desc standard deviation
 * 
 */

function calculateQuestionVariability(minRespondents = 100){

    if(!BigFiveData.isLoaded){
        console.warn("Question Variability: data not loaded");
        return[];
    }

    //Exclude countries with without enough respondents
    const eligibleItems = BigFiveData.countryItems.filter(
        row => row.respondent_count >= minRespondents && Number.isFinite(row.avg_scored_response)
    );

    //Group item averages by questionaire qustion
    const questionGroups = d3.group(
        eligibleItems,
        row => row.question_code
    );

    const results = [];

    for (const [questionCode, rows] of questionGroups) {
        
        const scores = rows.map(
            row => row.avg_scored_response
        );

        results.push({
            question_code: questionCode,
            question_text: rows[0].question_text,
            trait_code: rows[0].trait_code,
            country_count: scores.length,
            mean: d3.mean(scores),
            standard_deviation: d3.deviation(scores),
            min: d3.min(scores),
            max: d3.max(scores),
            range: d3.max(scores) - d3.min(scores)
        });
    }

    //Highest country-level variability first
    results.sort(
        (a,b) => b.standard_deviation - a.standard_deviation
    )

    return results;
}

/**
 * =============================================
 * initializeQuestionVariability
 * =============================================
 * Creates the initial question ranking
 * 
 * Reference:
 *  https://d3js.org/d3-selection
 *  https://d3js.org/d3-selection/joining
 *  https://d3js.org/d3-selection/modifying
 * 
 */
function initializeQuestionVariability(){

    const container = d3.select("#variability-view");

    if (container.empty()){
        console.error("Question variability container not found");
        return;
    }

    const questions = calculateQuestionVariability(100);

    //Personality Trait filter
    const traitOptions = [
        { code: "ALL", name:"All Traits"},
        { code: "EXT", name:"Extraversion"},
        { code: "EST", name:"Emotional Stability"},
        { code: "AGR", name:"Agreeableness"},
        { code: "CSN", name:"Conscientiousness"},
        { code: "OPN", name:"Openness"},
    ];

    //labeled dropdown
    const filterContainer = container.append("div")
        .attr("class", "ranking-controls");

    const traitGroup = filterContainer.append("div")
        .attr("class", "ranking-control-group");

    traitGroup.append("label")
        .attr("for", "variability-trait-filter")
        .text("Personality Trait");

    // personality trait dropdown.
    const traitSelect = traitGroup.append("select")
        .attr("id", "variability-trait-filter");
    
    traitSelect.selectAll("option")
        .data(traitOptions)
        .join("option")
        .attr("value", d => d.code)
        .text( d => d.name)

    //create a table to display the rankings
    const tableContainer = container.append("div").attr("class", "similar-table-container");

    const table = tableContainer.append("table").attr("class", "similar-results-table variability-table");

    const thead = table.append("thead");

    thead.append("tr")
        .selectAll("th")
        .data([
            "Rank",
            "Question",
            "Personality Trait",
            "Standard Deviation",
            "Range"
        ])
        .join("th")
        .text(d => d);
    
    const tbody = table.append("tbody");

   // const rows = tbody.selectAll("tr")
   //     .data(questions)
   //     .join("tr")
   //     .attr("data-question", d => d.question_code);
    const rows = tbody.selectAll("tr")
        .data(questions)
        .join("tr")
        .attr("data-question", d => d.question_code)
        .style("cursor", "pointer")
        .on("click", function(event, d){
            //highlight the selected question
            rows.classed("selected", false);

            d3.select(this).classed("selected", true);

           // open the country-level comparison modal
           openQuestionVariabilityModal(d);
        });

    //filter question rows by personality trait
    traitSelect.on("change", function(){
        const selectedTrait = this.value;

        //show all questions or only those belonging to the selected trait
        rows.style("display", d => {
            return selectedTrait === "ALL" || d.trait_code === selectedTrait ? null : "none";
        });

        console.log("Question Variability trait filter:", selectedTrait);
    });
    
    rows.append("td").text((d,i) => i + 1);
    //rows.append("td").text(d => d.question_code);
    //display the question code and questionaire text
    const questionCells = rows.append("td").attr("class", "variability-question-cell");

    questionCells.append("strong").text(d => d.question_code);
    questionCells.append("div")
        .attr("class", "variability-question-text")
        .text(d => d.question_text);

    rows.append("td").text(d => d.trait_code);
    //rows.append("td").text(d => d.standard_deviation.toFixed(3));
    
    //determine the max standard deviation for bar scaling
    const maxDeviation = d3.max(questions, d => d.standard_deviation);

    //display the stnd deviation as numeric value and bar
    const deviationCells = rows.append("td").attr("class", "variability-deviation-cell");

    const deviationBars = deviationCells.append("div").attr("class", "variability-bar-container");

    deviationBars.append("div")
        .attr("class", "variability-bar")
        .style("width", d => `${(d.standard_deviation / maxDeviation) * 100}%`);
    
    deviationCells.append("span")
        .attr("class", "variability-deviation-value")
        .text(d => d.standard_deviation.toFixed(3));

    rows.append("td").text(d => d.range.toFixed(3));

    
    console.log("Question Variability initialized:", questions.length, "questions");
}