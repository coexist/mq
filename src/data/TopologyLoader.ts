import { TopologyData } from "./TopologyTypes";

export class TopologyLoader {
    private readonly hotspotThreshold = 10;   // 1.0% of queues
    private readonly fireThreshold = 3;       // 0.3% of queues
    private readonly elevatedThreshold = 55;  // 5.5% of queues including hotspots

    public async loadInitialData(): Promise<TopologyData> {
        return this.getMockData();
    }

    private counter = 0;

    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }

    public getMockData(): TopologyData {
        this.counter++;
        const telemetryTick = Math.floor(this.counter / 4);
        
        const clusters: any[] = [];
        const channels: any[] = [];

        // Generate 5 clusters
        const clusterNames = ["CLUSTER.PROD", "CLUSTER.QA", "CLUSTER.DEV", "CLUSTER.UAT", "CLUSTER.SANDBOX"];
        
        for (let c = 0; c < clusterNames.length; c++) {
            const clusterName = clusterNames[c];
            const qms = [];
            
            // Randomly 3 to 6 QMs per cluster
            // Use deterministic randomness based on index
            const numQms = 3 + (c % 4); 
            
            for (let q = 0; q < numQms; q++) {
                const qmName = `QM${c}${q}`;
                const queues = [];
                let totalDepth = 0;
                let totalCapacity = 0;
                let hottestAge = 0;
                
                // ~200 to 230 queues per QM
                const numQueues = 200 + ((c + q) % 30);
                
                for (let i = 0; i < numQueues; i++) {
                    const queueName = `${clusterName}.${qmName}.Q${i}`;

                    const queueProfile = Math.abs((((c + 1) * 73856093) ^ ((q + 1) * 19349663) ^ ((i + 1) * 83492791))) % 1000;
                    const capacityBand = queueProfile % 100;
                    let capacity = 5000;
                    if (capacityBand >= 48 && capacityBand < 84) {
                        capacity = 10000;
                    } else if (capacityBand >= 84 && capacityBand < 94) {
                        capacity = 20000;
                    } else if (capacityBand >= 94 && capacityBand < 99) {
                        capacity = 50000;
                    } else if (capacityBand >= 99) {
                        capacity = 100000;
                    }
                    
                    // Fluctuating depth with a very strong near-zero bias.
                    // Most queues sit at 0-1, a small elevated band rises above that,
                    // and only a tiny hotspot population carries meaningful backlog.
                    const cycleSpeed = 0.05 + ((i % 5) * 0.02);
                    const phase = i * 1.5;
                    const wave = (Math.sin(telemetryTick * cycleSpeed + phase) + 1) / 2;

                    let depth = 0;
                    let age = 0;

                    if (queueProfile < this.fireThreshold) {
                        const hotspotRatio = 0.75 + (wave * 0.2);
                        depth = Math.max(25, Math.floor(capacity * hotspotRatio));
                        age = Math.floor(130 + (wave * 110));
                    } else if (queueProfile < this.hotspotThreshold) {
                        const hotspotRatio = 0.18 + (wave * wave * 0.36);
                        depth = Math.max(5, Math.floor(capacity * hotspotRatio));
                        age = Math.floor(65 + (wave * 45));
                    } else if (queueProfile < this.elevatedThreshold) {
                        const elevatedMax = Math.max(6, Math.min(600, Math.floor(capacity * 0.06)));
                        depth = 2 + Math.floor(wave * elevatedMax);
                        age = Math.floor(18 + (wave * 50));
                    } else {
                        if (wave > 0.997) {
                            depth = 3;
                            age = Math.floor(70 + (wave * 40));
                        } else if (wave > 0.985) {
                            depth = 2;
                            age = Math.floor(32 + (wave * 22));
                        } else if (wave > 0.93) {
                            depth = 1;
                            age = Math.floor(10 + (wave * 12));
                        } else if (wave > 0.7) {
                            depth = 1;
                            age = Math.floor(wave * 8);
                        }
                    }
                    
                    queues.push({
                        name: queueName,
                        capacity,
                        depth,
                        oldestMessageAgeSeconds: age
                    });

                    totalDepth += depth;
                    totalCapacity += capacity;
                    hottestAge = Math.max(hottestAge, age);
                }

                const backlogRatio = totalDepth / Math.max(1, totalCapacity);
                const cpuWave = (Math.sin((telemetryTick * 0.22) + (c * 1.1) + (q * 1.6)) + 1) / 2;
                const memoryWave = (Math.cos((telemetryTick * 0.17) + (c * 0.8) + (q * 1.3)) + 1) / 2;
                const cpuUsagePercent = this.clamp(
                    Math.round(18 + (cpuWave * 36) + (backlogRatio * 95) + Math.min(18, hottestAge / 12)),
                    8,
                    99
                );
                const memoryUsagePercent = this.clamp(
                    Math.round(24 + (memoryWave * 30) + (backlogRatio * 135) + Math.min(24, hottestAge / 8)),
                    12,
                    99
                );
                
                qms.push({
                    name: qmName,
                    cpuUsagePercent,
                    memoryUsagePercent,
                    queues
                });
            }
            
            clusters.push({
                name: clusterName,
                queueManagers: qms
            });
        }

        // Add some channels
        channels.push({
            fromCluster: "CLUSTER.PROD", fromQueueManager: "QM00",
            toCluster: "CLUSTER.PROD", toQueueManager: "QM01",
            status: (telemetryTick % 30 > 25) ? "WARNING" : "RUNNING",
            traffic: 0.8 + Math.sin(telemetryTick * 0.1) * 0.2
        });
        
        channels.push({
            fromCluster: "CLUSTER.PROD", fromQueueManager: "QM01",
            toCluster: "CLUSTER.QA", toQueueManager: "QM10",
            status: "RUNNING",
            traffic: 0.3
        });
        
        channels.push({
            fromCluster: "CLUSTER.QA", fromQueueManager: "QM11",
            toCluster: "CLUSTER.DEV", toQueueManager: "QM20",
            status: (telemetryTick % 40 > 35) ? "ERROR" : "RUNNING",
            traffic: 0.1
        });

        channels.push({
            fromCluster: "CLUSTER.DEV", fromQueueManager: "QM20",
            toCluster: "CLUSTER.SANDBOX", toQueueManager: "QM40",
            status: "RUNNING",
            traffic: 0.5
        });

        channels.push({
            fromCluster: "CLUSTER.PROD", fromQueueManager: "QM02",
            toCluster: "CLUSTER.UAT", toQueueManager: "QM30",
            status: (telemetryTick % 20 > 15) ? "WARNING" : "RUNNING",
            traffic: 0.6
        });

        return {
          timestamp: new Date().toISOString(),
          clusters,
          channels
        };
    }
}
