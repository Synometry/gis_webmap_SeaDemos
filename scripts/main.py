# main.py
# Holden Bailey 2026
#
# Calls each dataset-specific script in sequence

import aggregation_script
import bls_data_script
import config
import permit_db
import processing_scripts
import sodp_data_script
import tract_data_script

def main():
    # Data acquisition
    # - Census tracts
    tract_data_script.reset_tables()
    tract_data_script.fetch_data()
    tract_data_script.upload_to_db()
    # - CRAs
    tract_data_script.dissolve_tracts()
    # - Inflation factors
    bls_data_script.reset_tables()
    bls_data_script.fetch_data()
    bls_data_script.upload_to_db()
    # - Permits
    sodp_data_script.reset_tables()
    sodp_data_script.fetch_data()
    sodp_data_script.upload_to_db()

    # Processing
    # - Adjusting for inflation
    processing_scripts.calculate_adj_est()
    # - Calculate spatial relationships
    processing_scripts.assign_polyids_to_permits()
    # Establishing Aggregate Views
    aggregation_script.setup_db_objects()

if __name__ == '__main__':
    main()