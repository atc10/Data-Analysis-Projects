Big Five Personality Data Preparation


DESCRIPTION

This directory contains the Microsoft SQL Server scripts used to prepare the Big Five Personality Test 
dataset for statistical analysis and interactive visualization.

The scripts validate questionnaire responses, standardize country information, calculate Big Five 
personality scores, and create views for exporting analysis datasets.

REQUIREMENTS
- Microsoft SQL Server
- SQL Server Management Studio (SSMS)
- Big Five Personality Dataset (https://www.kaggle.com/datasets/sarmentor/big-5-personality-test)
- Sufficient database storage for approximately one million records

DATABASE SETUP

1. In SSMS, create a database named BigFiveResearch
2. Import the Big Five Personality Dataset CSV using:
    Database > Tasks > Import Flat File
    
    Use dbo.tblBigFiveRaw as the destination table.

    The import process should create and populate the raw data table. Verify that the imported columns match
    the scheme documented in tblBigFiveRaw.sql

    tblBigFiveRaw.sql is provided as a schema reference and should NOT be executed.  The import wizard will create the table.

3. Execute tblQuestion.sql to create and populate dbo.tblQuestion with the 50 questionnaire definitions and reverse-key indicators.


DATA PREPARATION

1. 01_DataProfiling.sql : Profiles questionnaire responses and counts valid and invalid records
2. 02_CreateCountryReference.sql : Creates dbo.tblCountry with standardized country codes and names
3. 03_CleanRespondents.sql : Creates dbo.tblRespondent, retaining complete questionnaires with valid responses and standardizing country information.
4. 04_ScoreRespondents.sql : Calculates the five Big Five personality trait scores, including adjustments for reverse-keyed questions
5. 05_CreateAnalysisViews.sql : Creates views for country-level trait scores, questionnaire-item averages, and respondent-level analysis

EXPORTING DATA

Execute the queries in 06_ExportData.sql to generate the datasets.

The primary visualization datasets are:
- country_traits.csv - Country-level Big Five scores.
- country_items.csv - Country-Level averages for all 50 Questionnaire items

The export script also contains queries for respondent-level data and questionnaire reference information used during analysis

Export each query result to CSV, preserving column headers and expected column order.

The clustering datasets used by the visualization were generated separately using Python analysis code and are not produced by these SQL scripts

NOTES
- These scripts assume the database is named BigFiveResearch
- Run the scripts against a clean database in the documented order
- The original dataset CSV not included in the submission
- The completed visualization does not required SQL server because the prepared files are included separately
- The SQL scripts document the data preparation process and are provided for reproducibility and future development