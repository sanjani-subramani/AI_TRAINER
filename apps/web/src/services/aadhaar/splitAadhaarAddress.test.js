import { splitAadhaarAddress } from "./splitAadhaarAddress";

describe("splitAadhaarAddress utility", () => {
  it("splits real-world Aadhaar address from user screenshot: 'Kalibillod, Indore Madhya Pradesh - 453001'", () => {
    const result = splitAadhaarAddress("Kalibillod, Indore Madhya Pradesh - 453001");
    expect(result).toEqual({
      doorNo: "",
      landmark: "",
      address: "Kalibillod",
      pincode: "453001",
      city: "",
      district: "Indore",
      state: "Madhya Pradesh",
      country: "India",
    });
  });

  it("splits address with relationship prefix, door number, landmark, locality, district, state, and pincode", () => {
    const raw =
      "S/O: Jagadish, H.No. 12-34/1, Near Old Shiva Temple, Kalibillod, Indore, Madhya Pradesh 453001";
    const result = splitAadhaarAddress(raw);
    expect(result).toEqual({
      doorNo: "H.No. 12-34/1",
      landmark: "Near Old Shiva Temple",
      address: "Kalibillod",
      pincode: "453001",
      city: "",
      district: "Indore",
      state: "Madhya Pradesh",
      country: "India",
    });
  });

  it("handles Door No with simple number and multiple street parts", () => {
    const raw =
      "Flat No 302, Sai Residency, Opp. City Hospital, 5th Cross, Rajaji Nagar, Bangalore, Karnataka - 560010";
    const result = splitAadhaarAddress(raw);
    expect(result).toEqual({
      doorNo: "Flat No 302",
      landmark: "Opp. City Hospital",
      address: "Sai Residency, 5th Cross, Rajaji Nagar",
      pincode: "560010",
      city: "",
      district: "Bangalore",
      state: "Karnataka",
      country: "India",
    });
  });

  it("handles standalone numeric door number: '12, Main Road, Bangalore, Karnataka - 560001'", () => {
    const raw = "12, Main Road, Bangalore, Karnataka - 560001";
    const result = splitAadhaarAddress(raw);
    expect(result).toEqual({
      doorNo: "12",
      landmark: "",
      address: "Main Road",
      pincode: "560001",
      city: "",
      district: "Bangalore",
      state: "Karnataka",
      country: "India",
    });
  });

  it("handles state abbreviation like MP", () => {
    const raw = "D.No 4-51, Kalibillod, Indore, MP 453001";
    const result = splitAadhaarAddress(raw);
    expect(result).toEqual({
      doorNo: "D.No 4-51",
      landmark: "",
      address: "Kalibillod",
      pincode: "453001",
      city: "",
      district: "Indore",
      state: "Madhya Pradesh",
      country: "India",
    });
  });

  it("handles empty or null inputs gracefully", () => {
    expect(splitAadhaarAddress("")).toEqual({
      doorNo: "",
      landmark: "",
      address: "",
      pincode: "",
      city: "",
      district: "",
      state: "",
      country: "India",
    });

    expect(splitAadhaarAddress(null, "560001")).toEqual({
      doorNo: "",
      landmark: "",
      address: "",
      pincode: "560001",
      city: "",
      district: "",
      state: "",
      country: "India",
    });
  });
});
