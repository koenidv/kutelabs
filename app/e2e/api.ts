import { installFakeGoogle } from "../../server/test/fakeGoogle"

/** The real API, only Google is replaced */
installFakeGoogle(process.env["GOOGLE_CLIENT_ID"]!)
const { default: server } = await import("../../server/src/index")
export default server
