import {WebSocketServer, WebSocket} from "ws";
import {createClient} from 'redis'

const wss = new WebSocketServer({port: 8080})

const Publishclient = createClient();
Publishclient.connect();

const SubscribeClient = createClient();
SubscribeClient.connect();

const subscriptions: {[key: string]: {
    ws: WebSocket,
    rooms: string[]
}} = {

}

setInterval(() => {
    console.log(subscriptions);
}, 3000);

wss.on("connection", function connection(userSocket) {
    const id = randomId();

    subscriptions[id] = {
        ws: userSocket,
        rooms: []
    }

    userSocket.on('message', (data) => {
        console.log("recieved data: %s", data);
        const usermessage = JSON.parse(data as unknown as string);
        userSocket.send("Hey you send me this data: " + data);

        if(usermessage.type === "SUBSCRIBE"){
            subscriptions[id].rooms.push(usermessage.room)
            if (oneUserSubscribedTo(usermessage.room)) {
                console.log("SUBSCRIBING to pubsub")
                SubscribeClient.subscribe(usermessage.room, (message) => {
                    const parsedMessage = JSON.parse(message);
                    Object.keys(subscriptions).forEach((userId) => {
                        const {ws, rooms} = subscriptions[userId];
                        if(rooms.includes(parsedMessage.roomId)) {
                            ws.send(parsedMessage.message)
                        }
                    })
                })
            }
        }

        if (usermessage.type === "UNSUBSCRIBE"){
            subscriptions[id].rooms = subscriptions[id].rooms.filter(x => x !== usermessage.room)
            if(lastPersonLeftRoom(usermessage.room)) {
                console.log("UNSUBSCRIBING from pubsub")
                SubscribeClient.unsubscribe(usermessage.room)
            }
        }

        if(usermessage.type === "sendMessage") {
            const message = usermessage.message;
            const roomId = usermessage.roomId;

            // Object.keys(subscriptions).forEach((userId) => {
            //     const {ws, rooms} = subscriptions[userId];
            //     if(rooms.includes(roomId)) {
            //         ws.send(message)
            //     }
            // });

            Publishclient.publish(roomId, JSON.stringify({
                type: "sendMessage",
                roomId: roomId,
                message
            }))
        }
    })

    // ws.send("something baby")
})

function randomId() {
    return Math.random();
}

function oneUserSubscribedTo(roomId: string) {
    let totalInterestedPeople = 0;
    Object.keys(subscriptions).map(userId => {
        if(subscriptions[userId].rooms.includes(roomId)) {
            totalInterestedPeople++;
        }
    })

    if (totalInterestedPeople == 1){
        return true;
    }

    return false;
}

function lastPersonLeftRoom(roomId: string){
    let totalInterestedPeople = 0;
    Object.keys(subscriptions).map(userId => {
        if(subscriptions[userId].rooms.includes(roomId)) {
            totalInterestedPeople++;
        }
    })

    if (totalInterestedPeople == 0){
        return true;
    }

    return false;
}


