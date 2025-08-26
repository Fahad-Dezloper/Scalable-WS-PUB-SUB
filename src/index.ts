import {WebSocketServer, WebSocket} from "ws";

const wss = new WebSocketServer({port: 8080})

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
        }

        if(usermessage.type === "sendMessage") {
            const message = usermessage.message;
            const roomId = usermessage.roomId;

            Object.keys(subscriptions).forEach((userId) => {
                const {ws, rooms} = subscriptions[userId];
                if(rooms.includes(roomId)) {
                    ws.send(message)
                }
            });
        }
    })

    // ws.send("something baby")
})

function randomId() {
    return Math.random();
}