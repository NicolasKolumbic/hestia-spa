import { DeviceChannelDto } from "./device-channel.dto";

export interface DeviceDto {
    id: string;
    name: string;
    siteId?: string;
    zoneId?: string;
    gatewayId?: string;
    deviceTypeId?: string;
    manufacturer?: string;
    model?: string;
    serialNumber?: string;
    status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
    channels: DeviceChannelDto[];
}