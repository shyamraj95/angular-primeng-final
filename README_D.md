@Query(value =
    // Step 1: Find the single, latest completion date for each verification to prevent duplicates.
    "WITH latest_completed_verif AS ( " +
    "    SELECT APP_SEQ_ID, CREATED_DT " +
    "    FROM ( " +
    "        SELECT " +
    "            avp_inner.APP_SEQ_ID, " +
    "            avp_inner.CREATED_DT, " +
    "            ROW_NUMBER() OVER (PARTITION BY avp_inner.APP_SEQ_ID ORDER BY avp_inner.CREATED_DT DESC) as rn " +
    "        FROM APP_VERIF_PROCESS_TX avp_inner " +
    "        WHERE avp_inner.STS_CODE = 'ST08' " +
    "    ) " +
    "    WHERE rn = 1 " +
    "), " +
    // Step 2: Join all tables and calculate the age just once.
    "report_data_with_age AS ( " +
    "    SELECT " +
    "        at.APP_REF_NO, " +
    "        av.APP_SEQ_ID, " +
    "        bm.BRN_NAME, " +
    "        bm.BRN_CODE, " +
    "        ad.ADVCT_NAME, " +
    "        av.ASSIGN_ID, " +
    "        av.ASSIGN_DT, " +
    "        av.STS_CODE, " +
    "        av.VERIF_TYPE_CODE, " +
    "        lcv.CREATED_DT as completedDate, " +
    "        TRUNC( " +
    "            CASE " +
    "                WHEN :statusType = 'COMPLETED' AND lcv.CREATED_DT IS NOT NULL THEN lcv.CREATED_DT " +
    "                ELSE SYSDATE " +
    "            END " +
    "        ) - TRUNC(av.ASSIGN_DT) AS days_taken " +
    "    FROM APP_VERIF_TX av " +
    "    INNER JOIN APP_TX at ON av.APP_SEQ_ID = at.APP_SEQ_ID " +
    "    INNER JOIN BRANCH_MS bm ON at.BRN_CODE = bm.BRN_CODE " +
    "    INNER JOIN MST_ADVOCATE ad ON av.ASSIGN_ID = ad.ADVCT_ID " +
    "    LEFT JOIN latest_completed_verif lcv ON av.APP_SEQ_ID = lcv.APP_SEQ_ID " +
    "    WHERE av.VERIF_TYPE_CODE = 'ITLV' " +
    "      AND bm.CIR_CODE = :cirCode " +
    "      AND av.ASSIGN_DT BETWEEN :fromDate AND :toDate " +
    "      AND av.ASSIGN_ID = :assignId " +
    "      AND ((:statusType = 'PENDING' AND av.STS_CODE IN ('ST02', 'ST06', 'ST14')) " +
    "           OR (:statusType = 'COMPLETED' AND av.STS_CODE IN ('ST08'))) " +
    ") " +
    // Step 3: Select the final data with a simple, clean filter.
    "SELECT " +
    "    APP_REF_NO as appRefNo, " +
    "    APP_SEQ_ID as appSeqId, " +
    "    BRN_NAME as branchName, " +
    "    BRN_CODE as branchCode, " +
    "    ADVCT_NAME as assigneeName, " +
    "    ASSIGN_ID as assignId, " +
    "    ASSIGN_DT as assignDate, " +
    "    STS_CODE as currentStatus, " +
    "    VERIF_TYPE_CODE as verificationType, " +
    "    completedDate, " +
    "    days_taken as daysTaken " +
    "FROM report_data_with_age " +
    "WHERE :dayRange = 'ALL' " +
    "   OR (:dayRange = 'LESS_10' AND days_taken <= 10) " +
    "   OR (:dayRange = 'BETWEEN_11_20' AND days_taken BETWEEN 11 AND 20) " +
    "   OR (:dayRange = 'MORE_30' AND days_taken > 30) " +
    "ORDER BY ASSIGN_DT DESC",
    nativeQuery = true)
List<VerificationListResponse> getITLVVerificationList(
    @Param("cirCode") String cirCode,
    @Param("fromDate") Date fromDate,
    @Param("toDate") Date toDate,
    @Param("statusType") String statusType,
    @Param("dayRange") String dayRange,
    @Param("assignId") String assignId);
////////////////////////



WITH latest_completed_verif AS (
    SELECT APP_SEQ_ID, CREATED_DT
    FROM (
        SELECT
            avp.APP_SEQ_ID,
            avp.CREATED_DT,
            ROW_NUMBER() OVER (
                PARTITION BY avp.APP_SEQ_ID
                ORDER BY avp.CREATED_DT DESC
            ) AS rn
        FROM APP_VERIF_PROCESS_TX avp
        WHERE avp.STS_CODE = 'ST08'
    ) t
    WHERE rn = 1
),
report_data_with_age AS (
    SELECT
        at.APP_REF_NO,
        av.APP_SEQ_ID,
        bm.BRN_NAME,
        bm.BRN_CODE,
        ad.ADVCT_NAME,
        av.ASSIGN_ID,
        av.ASSIGN_DT,
        av.STS_CODE,
        av.VERIF_TYPE_CODE,
        lcv.CREATED_DT AS completedDate,
        FLOOR(
            CASE 
                WHEN :statusType = 'COMPLETED' AND lcv.CREATED_DT IS NOT NULL 
                    THEN lcv.CREATED_DT - av.ASSIGN_DT
                ELSE SYSDATE - av.ASSIGN_DT
            END
        ) AS days_taken
    FROM APP_VERIF_TX av
    JOIN APP_TX at 
        ON av.APP_SEQ_ID = at.APP_SEQ_ID
    JOIN BRANCH_MS bm 
        ON at.BRN_CODE = bm.BRN_CODE
    JOIN MST_ADVOCATE ad 
        ON av.ASSIGN_ID = ad.ADVCT_ID
    LEFT JOIN latest_completed_verif lcv 
        ON av.APP_SEQ_ID = lcv.APP_SEQ_ID
    WHERE av.VERIF_TYPE_CODE = 'ITLV'
      AND bm.CIR_CODE = :cirCode
      AND av.ASSIGN_DT BETWEEN :fromDate AND :toDate
      AND av.ASSIGN_ID = :assignId
      AND (
            (:statusType = 'PENDING' AND av.STS_CODE IN ('ST02', 'ST06', 'ST14'))
         OR (:statusType = 'COMPLETED' AND av.STS_CODE IN ('ST08'))
      )
)
SELECT
    APP_REF_NO AS appRefNo,
    APP_SEQ_ID AS appSeqId,
    BRN_NAME AS branchName,
    BRN_CODE AS branchCode,
    ADVCT_NAME AS assigneeName,
    ASSIGN_ID AS assignId,
    ASSIGN_DT AS assignDate,
    STS_CODE AS currentStatus,
    VERIF_TYPE_CODE AS verificationType,
    completedDate,
    days_taken AS daysTaken
FROM report_data_with_age
WHERE :dayRange = 'ALL'
   OR (:dayRange = 'LESS_10' AND days_taken <= 10)
   OR (:dayRange = 'BETWEEN_11_20' AND days_taken BETWEEN 11 AND 20)
   OR (:dayRange = 'MORE_30' AND days_taken > 30)
ORDER BY ASSIGN_DT DESC;



/////////////////




$(document).ready(function () {
    let data = [
        { id: 1, name: "John Doe", age: 25 },
        { id: 2, name: "Jane Smith", age: 30 },
        { id: 3, name: "Mike Brown", age: 22 },
        { id: 4, name: "Emily White", age: 28 }
    ];

    let filteredData = [...data];
    let sortOrder = {};

    function renderTable(list) {
        let rows = '';
        list.forEach(item => {
            rows += `
              <tr>
                <td>${item.id}</td>
                <td>${item.name}</td>
                <td>${item.age}</td>
              </tr>`;
        });
        $("#tableBody").html(rows);
    }

    renderTable(filteredData);

    $("#searchInput").on("input", function () {
        let keyword = $(this).val().toLowerCase();
        filteredData = data.filter(item =>
            item.id.toString().includes(keyword) ||
            item.name.toLowerCase().includes(keyword) ||
            item.age.toString().includes(keyword)
        );
        renderTable(filteredData);
    });

    $(".sortable").on("click", function () {
        let field = $(this).data("field");

        // Toggle sort order
        sortOrder[field] = sortOrder[field] === "asc" ? "desc" : "asc";

        // Sort data
        filteredData.sort((a, b) => {
            if (a[field] < b[field]) return sortOrder[field] === "asc" ? -1 : 1;
            if (a[field] > b[field]) return sortOrder[field] === "asc" ? 1 : -1;
            return 0;
        });

        // Reset all icons to default
        $(".sortable i").removeClass("fa-sort-up fa-sort-down").addClass("fa-sort");

        // Set icon for current column
        let icon = $(this).find("i");
        if (sortOrder[field] === "asc") {
            icon.removeClass("fa-sort").addClass("fa-sort-up");
        } else {
            icon.removeClass("fa-sort").addClass("fa-sort-down");
        }

        renderTable(filteredData);
    });
});