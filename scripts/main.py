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

def export():
    poly_tables = [tract_data_script.tract_table, tract_data_script.cra_table, sodp_data_script.permit_table]
    for p_t in poly_tables:
        permit_db.download_as_geojson(p_t, config.dir_external_data()/f'{p_t.name}')
    view_tables = [aggregation_script.m_agg_view, aggregation_script.y_agg_view, aggregation_script.tract_agg_view, aggregation_script.cra_agg_view]
    for v_t in view_tables:
        permit_db.download_as_csv(v_t, config.dir_external_data()/f'{v_t.name}')

def figures():
    ...

if __name__ == '__main__':
    # main()
    export()