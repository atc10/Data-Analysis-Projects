BIG FIVE PERSONALITY EXPLORER


DESCRIPTION

This application provides interactive visualizations for exploring geographic patterns and question-level differences
in the Big Five Personality Test dataset.

The application currently includes:

1. World Map: Interactive choropleth map with personality trait selection, respondent filtering, zoom/pan, tooltips,
and country profiles

2. Country Rankings: Interactive comparison and ranking of countries by personality trait averages.

3. Similar Scores: Identifies countries with similar aggregate scores and supports detailed questionnaire-level comparisons

4. Question Variability: Identifies individual questions that have the greatest variability in average responses across countries

4. Clustering:  Explore the geographic distribution and relative concentration of four selected personality patterns identified through Gaussian Mixture Model (GMM) analysis.
                Examine distinctive questionaire responses associated with each pattern.

The application runs locally in a web browser. No database connection or application compilation is required.


REQUIREMENTS

Windows, macOS, or Linux
Modern Web Browser (Chrome, Edge...)
Python3 installed

Note: Python is only used to launch a local HTTP server. No additional Python packages are required


INSTALLATION

1. Extract the team092final.zip to a local folder
2. Navigate to CODE/BigFiveExporer
3. Verify that the directory contains index.html and the css/, js/, and data/ folders.
4. Ensure Python 3 is installed and accessible from a terminal


EXECUTION

1. Open a terminal or command prompt
2. Navigate to CODE/BigFiveExporer (the folder containing index.html)
3. Start the local web server:
   python -m http.server 8000
4. Open a web browser and navigate to http://localhost:8000
5. Select a visualization tab to begin exploring the data

To stop the server, return to the terminal and press Ctrl+C 


IMPORTANT NOTES

1. Do not open index.html directly by double-clicking it. The application loads CSV and GeoJSON files through
HTTP requests and should be run through a local web server.

2. The preprocessed CSV files are included in the data directory. SQL Server and the original Kaggle dataset 
are not required to run the application

3. Keep the folder structure intact. The application uses relative paths to load its files

DEPENDENCIES AND DATA

The visualization is implemented using HTML, CSS, JavaScript, and D3.js V7. D3.js is included locally in the application package,
so internet connection is not required.

The application uses preprocessed CSV files containing country-level personality scores, questionnaire item averages, and clustering results.
Geographic boundaries are provided through a GeoJSON file.

Runtime data files:
 - country_traits.csv : aggregate Big Five trait scores by country.
 - country_items.csv : Country-level questionnaire-item averages and question descriptions.
 - country_lift_TRIAL.csv : Country-level clustering summaries.
 - map_lift_TRIAL.csv : Geographic lift results for four selected personality types.
 - type_questions_TRIAL.csv : Distinctive questionaire items for each personality type.
 - world.geojson : Geographic boundaries for the interactive maps.

 All required runtime data files are included in the package. The original survey dataset and SQL Server database are no required to run the visualization.

 The application performs no server-side data processing. Python's built in HTTP server is used only to server the static files 


PACKAGE CONTENTS

The CODE directory contains three components:

1. BigFiveExporer/
   Contains the interactive visualization application

2. DataPreparation/
   Contains Microsof SQL Server scripts for importing, validating, cleaning, scoring, and aggregating the Big Five questionnaire dataset.

3. Clustering/
   Contains Python notebooks implementing K-means clustering and Gaussian Mixture Model (GMM) analysis, including geographic lift calculations


REPRODUCIBILITY

The interactive visualization includes all necessary runtime data and can be executed directly after extracting the submission package.

Reproducing the original data preparation and clustering experiments requires additional software and source datasets, as documented in the 
corresponding folders. Large source and intermediate datasets are not included in the submission package.




ORIGINAL DATA SOURCES

Big Five Personality Test: 
https://www.kaggle.com/datasets/tunguz/big-five-personality-test
https://ipip.ori.org/newBigFive5broadKey.htm

Natural Earth Geographic Data:
https://www.naturalearthdata.com/

CLDR Territories:
https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-localenames-full/main/en/territories.json

Geo Countries GeoJSON
https://github.com/datasets/geo-countries

