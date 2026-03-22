import { TopologyData } from "./TopologyTypes";

export class TopologyLoader {
    public async loadInitialData(): Promise<TopologyData> {
        return this.getMockData();
    }

    private counter = 0;

    public getMockData(): TopologyData {
        this.counter++;
        
        const clusters: any[] = [];
        const channels: any[] = [];

        // Generate 3 clusters
        const clusterNames = ["CLUSTER.PROD", "CLUSTER.QA", "CLUSTER.DEV"];
        
        for (let c = 0; c < clusterNames.length; c++) {
            const clusterName = clusterNames[c];
            const qms = [];
            
            // Randomly 3 to 6 QMs per cluster
            // Use deterministic randomness based on index
            const numQms = 3 + (c % 4); 
            
            for (let q = 0; q < numQms; q++) {
                const qmName = `QM${c}${q}`;
                const queues = [];
                
                // 5 to 15 queues per QM
                const numQueues = 5 + ((c + q) % 10);
                
                for (let i = 0; i < numQueues; i++) {
                    const queueName = `${clusterName}.${qmName}.Q${i}`;
                    
                    // Capacity between 1000 and 20000
                    const capacity = 1000 + (((c + q + i) * 3457) % 19000);
                    
                    // Fluctuating depth
                    const cycleSpeed = 0.05 + ((i % 5) * 0.02);
                    const phase = i * 1.5;
                    const depthSine = Math.sin(this.counter * cycleSpeed + phase);
                    
                    // Transform sine (-1 to 1) into a 0 to capacity value, with a bias towards 0 so it's not always full
                    // depthSine is -1 to 1. make it 0 to 1
                    let depthRatio = (depthSine + 1) / 2;
                    // square it so it favors lower values
                    depthRatio = depthRatio * depthRatio; 
                    
                    const depth = Math.floor(depthRatio * capacity * 1.1); // sometimes over max capacity
                    
                    // Fluctuating age
                    let age = 0;
                    if (depth > 0) {
                        age = Math.floor(((Math.sin(this.counter * 0.02) + 1) / 2) * 2500); // 0 to 2500
                    }
                    
                    queues.push({
                        name: queueName,
                        capacity,
                        depth: Math.max(0, depth),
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

        return {
          timestamp: new Date().toISOString(),
          clusters,
          channels
        };
    }
}
