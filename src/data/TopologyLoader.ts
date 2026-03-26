import { TopologyData } from "./TopologyTypes";

export class TopologyLoader {
    private readonly hotspotThreshold = 8;   // 0.8% of queues
    private readonly elevatedThreshold = 45; // 4.5% of queues including hotspots

    public async loadInitialData(): Promise<TopologyData> {
        return this.getMockData();
    }

    private counter = 0;

    public getMockData(): TopologyData {
        this.counter++;
        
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
                
                // ~200 to 230 queues per QM
                const numQueues = 200 + ((c + q) % 30);
                
                for (let i = 0; i < numQueues; i++) {
                    const queueName = `${clusterName}.${qmName}.Q${i}`;
                    
                    // Capacity between 1000 and 20000
                    const capacity = 1000 + (((c + q + i) * 3457) % 19000);
                    
                    // Fluctuating depth with a very strong near-zero bias.
                    // Most queues sit at 0-1, a small elevated band rises above that,
                    // and only a tiny hotspot population carries meaningful backlog.
                    const cycleSpeed = 0.05 + ((i % 5) * 0.02);
                    const phase = i * 1.5;
                    const wave = (Math.sin(this.counter * cycleSpeed + phase) + 1) / 2;
                    const queueProfile = Math.abs((((c + 1) * 73856093) ^ ((q + 1) * 19349663) ^ ((i + 1) * 83492791))) % 1000;

                    let depth = 0;
                    let age = 0;

                    if (queueProfile < this.hotspotThreshold) {
                        const hotspotRatio = 0.08 + (wave * wave * 0.42);
                        depth = Math.max(5, Math.floor(capacity * hotspotRatio));
                        age = Math.floor(600 + (wave * 2600));
                    } else if (queueProfile < this.elevatedThreshold) {
                        const elevatedMax = Math.max(4, Math.min(120, Math.floor(capacity * 0.012)));
                        depth = 2 + Math.floor(wave * elevatedMax);
                        age = Math.floor(90 + (wave * 900));
                    } else {
                        if (wave > 0.992) {
                            depth = 3;
                            age = Math.floor(60 + (wave * 120));
                        } else if (wave > 0.975) {
                            depth = 2;
                            age = Math.floor(30 + (wave * 90));
                        } else if (wave > 0.9) {
                            depth = 1;
                            age = Math.floor(wave * 20);
                        }
                    }
                    
                    queues.push({
                        name: queueName,
                        capacity,
                        depth,
                        oldestMessageAgeSeconds: age
                    });
                }
                
                qms.push({
                    name: qmName,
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
            status: (this.counter % 30 > 25) ? "WARNING" : "RUNNING",
            traffic: 0.8 + Math.sin(this.counter * 0.1) * 0.2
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
            status: (this.counter % 40 > 35) ? "ERROR" : "RUNNING",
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
            status: (this.counter % 20 > 15) ? "WARNING" : "RUNNING",
            traffic: 0.6
        });

        return {
          timestamp: new Date().toISOString(),
          clusters,
          channels
        };
    }
}
