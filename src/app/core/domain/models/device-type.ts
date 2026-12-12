export class DeviceType {
    id?: string;
    deviceTypeId: string;
    code: string;
    name: string;
    defaultChannelCount: number;
    capabilities?: any;

    constructor(deviceTypeId: string, code: string, name: string, defaultChannelCount: number, capabilities?: any, id?: string) {
        this.id = id ?? deviceTypeId;
        this.deviceTypeId = deviceTypeId;
        this.code = code;
        this.name = name;
        this.defaultChannelCount = defaultChannelCount;
        this.capabilities = capabilities;
    }
}
