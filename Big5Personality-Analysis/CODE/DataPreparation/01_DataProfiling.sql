USE BigFiveResearch;
GO
/*-----------------------------------------------------------------------
-- 01_DataProfiling.sql
-- Check that all 50 questionaire responses fall within the range of 1-5
-----------------------------------------------------------------------*/

DECLARE @Conditions nvarchar(max);
DECLARE @SQL nvarchar(max);

SELECT @Conditions =
    STRING_AGG(
        CAST(
            'TRY_CONVERT(int, r.' + QUOTENAME(c.name) +
            ') BETWEEN 1 AND 5'
            AS nvarchar(max)
        ),
        ' AND '
    ) WITHIN GROUP (ORDER BY c.column_id)
FROM sys.columns AS c
WHERE c.object_id = OBJECT_ID('dbo.tblBigFiveRaw')
  AND c.column_id BETWEEN 1 AND 50;

SET @SQL = N'
SELECT
    COUNT_BIG(*) AS [TotalRespondents],
    SUM(
        CASE WHEN ' + @Conditions + N'
             THEN CAST(1 AS bigint)
             ELSE CAST(0 AS bigint)
        END
    ) AS [ValidRespondents],
    COUNT_BIG(*) -
    SUM(
        CASE WHEN ' + @Conditions + N'
             THEN CAST(1 AS bigint)
             ELSE CAST(0 AS bigint)
        END
    ) AS [InvalidRespondents]
FROM dbo.tblBigFiveRaw AS r;
';

EXEC sys.sp_executesql @SQL;