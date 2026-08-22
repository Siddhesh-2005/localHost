import { createClient } from "redis";
import { copyFinalDist, downloadS3Folder } from "./aws.ts";
import { buildProject } from "./utils.ts";

const subscriber = createClient();
subscriber.connect();

const publisher = createClient();
publisher.connect();

async function main(){
    while(1) {
        
        const res = await subscriber.brPop('build-queue',0)
        console.log(res);

        if (!res || !res.element) {
            console.log("res from redis queue is null");
            continue;
        }

        const id = res.element
        
        await downloadS3Folder(`output/${id}`)
        await buildProject(id);
        copyFinalDist(id);
        publisher.hSet("status", id, "deployed")
        
    }
}
main();