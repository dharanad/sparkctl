export const CATEGORY_COLORS = {
  'Core':       '#58a6ff',
  'Memory':     '#bc8cff',
  'Gluten':     '#f0883e',
  'Gluten DP':  '#e3b341',
  'SQL/CBO':    '#3fb950',
  'Hive':       '#56d364',
  'GCS/Hadoop': '#39d353',
  'JVM':        '#f778ba',
  'Debug':      '#f85149',
};

export const CATEGORIES = Object.keys(CATEGORY_COLORS);

let _id = 1;
export const nextId = () => _id++;
export const bumpId = (min) => { if (min >= _id) _id = min + 1; };

const mk = (key, value, category, enabled = true) => ({ id: _id++, key, value, category, enabled });

export const DEFAULT_CONFIGS = [
  // Core
  mk('spark.plugins',         'org.apache.gluten.GlutenPlugin',                            'Core'),
  mk('spark.shuffle.manager', 'org.apache.spark.shuffle.sort.ColumnarShuffleManager',       'Core'),

  // Memory
  mk('spark.memory.offHeap.enabled',            'true',  'Memory'),
  mk('spark.memory.offHeap.size',               '40g',   'Memory'),
  mk('spark.sql.columnVector.offheap.enabled',  'true',  'Memory', false),

  // Gluten
  mk('spark.gluten.ui.enabled', 'true', 'Gluten'),

  // Gluten DP
  mk('spark.gluten.dp.ui.enabled',                                   'true',  'Gluten DP', false),
  mk('spark.gluten.dp.enabled',                                      'true',  'Gluten DP', false),
  mk('spark.gluten.dp.project.enabled',                              'true',  'Gluten DP', false),
  mk('spark.gluten.dp.filter.enabled',                               'true',  'Gluten DP', false),
  mk('spark.gluten.dp.aggregate.enabled',                            'true',  'Gluten DP', false),
  mk('spark.gluten.dp.orderby.enabled',                              'true',  'Gluten DP', false),
  mk('spark.gluten.dp.topN.enabled',                                 'true',  'Gluten DP', false),
  mk('spark.gluten.dp.hashjoin.enabled',                             'true',  'Gluten DP', false),
  mk('spark.gluten.dp.opFusion.enabled',                             'true',  'Gluten DP', false),
  mk('spark.gluten.dp.cost.queryFallbackEnabled',                    'false', 'Gluten DP', false),
  mk('spark.gluten.dp.cost.stageFallbackEnabled',                    'false', 'Gluten DP', false),
  mk('spark.gluten.dp.types.decimal',                                'true',  'Gluten DP', false),
  mk('spark.gluten.dp.optimizeDistinctAggregateViaJoinRule.enabled', 'true',  'Gluten DP', false),

  // SQL / CBO
  mk('spark.sql.cbo.enabled',                                'true',          'SQL/CBO', false),
  mk('spark.sql.cbo.planStats.enabled',                      'true',          'SQL/CBO', false),
  mk('spark.sql.cbo.joinReorder.enabled',                    'true',          'SQL/CBO', false),
  mk('spark.sql.timestampType',                              'TIMESTAMP_NTZ', 'SQL/CBO', false),
  mk('spark.sql.orc.enableVectorizedReader',                 'true',          'SQL/CBO', false),
  mk('spark.sql.optimizer.runtimeFilter.number.threshold',   '0',             'SQL/CBO', false),

  // Hive
  mk('spark.hive.metastore.uris',         'thrift://127.0.0.1:9083', 'Hive', false),
  mk('spark.hive.metastore.warehouse.dir',
    'gs://gcs-bucket-dptrial-85be2aca-0c16-454a-b91e-c57dc49b3d7a/hive-warehouse', 'Hive', false),

  // GCS / Hadoop
  mk('spark.hadoop.fs.gs.impl',               'com.google.cloud.hadoop.fs.gcs.GoogleHadoopFileSystem', 'GCS/Hadoop', false),
  mk('spark.hadoop.google.cloud.auth.type',   'APPLICATION_DEFAULT',                                   'GCS/Hadoop', false),

  // JVM
  mk('spark.driver.extraClassPath',   '${gluten_jar}:${GCS_JARS}', 'JVM'),
  mk('spark.executor.extraClassPath', '${gluten_jar}:${GCS_JARS}', 'JVM'),
  mk('spark.driver.extraJavaOptions',
    '--add-opens=java.base/java.nio=ALL-UNNAMED --add-opens=java.base/sun.nio.ch=ALL-UNNAMED --add-exports=java.base/jdk.internal.misc=ALL-UNNAMED --add-exports=java.base/sun.nio.ch=ALL-UNNAMED -Dio.netty.tryReflectionSetAccessible=true -Dio.netty.noUnsafe=false',
    'JVM'),
  mk('spark.executor.extraJavaOptions',
    '--add-opens=java.base/java.nio=ALL-UNNAMED --add-opens=java.base/sun.nio.ch=ALL-UNNAMED --add-exports=java.base/jdk.internal.misc=ALL-UNNAMED --add-exports=java.base/sun.nio.ch=ALL-UNNAMED -Dio.netty.tryReflectionSetAccessible=true -Dio.netty.noUnsafe=false',
    'JVM'),

  // Debug
  mk('spark.log.level', 'INFO', 'Debug', false),
  mk('spark.driver.extraJavaOptions', '-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=6050', 'Debug', false),
];

export const DEFAULT_PROFILES = {
  default: { commandType: 'spark-sql', configs: DEFAULT_CONFIGS },
};
