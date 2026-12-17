-- Personality test entries saved by the website's eligibility form stored the dropdown
-- option ids (state "5", city "3", country "101") instead of names. Replace them with the
-- names from the form's fallback list (EligibilityForm.tsx in the website repo).
-- Only touches personality-test rows whose value is still a bare id, so it is safe to re-run.

UPDATE "InquiryLead" SET "state" = CASE trim("state")
    WHEN '1' THEN 'Delhi'
    WHEN '2' THEN 'Maharashtra'
    WHEN '3' THEN 'Karnataka'
    WHEN '4' THEN 'Uttar Pradesh'
    WHEN '5' THEN 'Tamil Nadu'
    WHEN '6' THEN 'Haryana'
    WHEN '7' THEN 'West Bengal'
    WHEN '8' THEN 'Gujarat'
    WHEN '9' THEN 'Telangana'
    WHEN '10' THEN 'Kerala'
    ELSE 'Other'
  END
WHERE "category" = 'personality-test'
  AND trim("state") IN ('1','2','3','4','5','6','7','8','9','10','other');

UPDATE "InquiryLead" SET "city" = CASE trim("city")
    WHEN '1' THEN 'New Delhi'
    WHEN '2' THEN 'Mumbai'
    WHEN '3' THEN 'Bengaluru'
    WHEN '4' THEN 'Noida'
    WHEN '5' THEN 'Gurugram'
    WHEN '6' THEN 'Pune'
    WHEN '7' THEN 'Hyderabad'
    WHEN '8' THEN 'Chennai'
    WHEN '9' THEN 'Kolkata'
    WHEN '10' THEN 'Ahmedabad'
    ELSE 'Other'
  END
WHERE "category" = 'personality-test'
  AND trim("city") IN ('1','2','3','4','5','6','7','8','9','10','other');

UPDATE "InquiryLead" SET "countryCode" = CASE trim("countryCode")
    WHEN '101' THEN '+91'
    WHEN '231' THEN '+1'
    WHEN '230' THEN '+44'
    WHEN '13' THEN '+61'
    WHEN '38' THEN '+1'
    WHEN '229' THEN '+971'
    WHEN '196' THEN '+65'
  END
WHERE "category" = 'personality-test'
  AND trim("countryCode") IN ('101','231','230','13','38','229','196');
