export class Zone {
    id?: string;
    zoneId!: string;
    siteId!: string;
    name!: string;
    deviceCount!: number;
    temp!: number;
    lightsOn!: number;
    icon?: string;
    sortOrder?: number;
}